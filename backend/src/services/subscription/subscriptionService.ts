import { inject, injectable } from "tsyringe";
import Stripe from "stripe";
import stripe from "../../config/stripe";
import SubscriptionRepository from "../../repositories/subscription/subscriptionRepository";
import PlatformRepository, { PlanInput } from "../../repositories/platform/platformRepository";
import SettingsService from "../platform/settingsService";
import { SUBSCRIPTION_PAYMENT_KIND } from "../../constants/subscription";
import { BadRequestError, ForbiddenError, NotFoundError } from "../../utils/error";
import { PublicPlan, SubscriptionStatus, describeSubscription, hasActiveSubscription } from "./subscriptionStatus";
import { nextBillingPeriod, toPublicPlan } from "./subscriptionStatus";
import { parsePlanInput } from "./planInput";

export type { PublicPlan, SubscriptionStatus } from "./subscriptionStatus";
export { describeSubscription, hasActiveSubscription, toPublicPlan } from "./subscriptionStatus";
export { parsePlanInput } from "./planInput";

@injectable()
class SubscriptionService {
  constructor(
    @inject("SubscriptionRepository") private readonly subscriptionRepository: SubscriptionRepository,
    @inject("PlatformRepository") private readonly platformRepository: PlatformRepository,
    @inject("SettingsService") private readonly settingsService: SettingsService
  ) {}

  async getFreeInvestorConnectionLimit(): Promise<number> {
    return (await this.settingsService.getSettings()).subscription.freeInvestorConnectionLimit;
  }

  async getPlans(): Promise<PublicPlan[]> {
    const settings = await this.settingsService.getSettings();
    if (!settings.subscription.enabled) return [];
    return (await this.platformRepository.listPlans(true)).map(toPublicPlan);
  }

  async getStatus(userId: string): Promise<SubscriptionStatus> {
    const user = await this.subscriptionRepository.findUser(userId);
    if (!user) throw new NotFoundError("User not found");
    return describeSubscription(user, await this.getFreeInvestorConnectionLimit());
  }

  async isActive(userId: string): Promise<boolean> {
    return hasActiveSubscription(await this.subscriptionRepository.findUser(userId));
  }

  async getHistory(userId: string) {
    return this.subscriptionRepository.listUserPayments(userId);
  }

  // ------------------------------------------------------- admin: plans

  async listAllPlans(): Promise<PublicPlan[]> {
    return (await this.platformRepository.listPlans(false)).map(toPublicPlan);
  }

  async createPlan(body: unknown): Promise<PublicPlan> {
    const input = parsePlanInput(body) as PlanInput;
    if (await this.platformRepository.findPlanByCode(input.code)) {
      throw new BadRequestError(`A plan with code "${input.code}" already exists`);
    }
    const currency = (await this.settingsService.getSettings()).subscription.currency;
    const plan = await this.platformRepository.createPlan({
      ...input,
      description: input.description ?? "",
      features: input.features ?? [],
      isActive: input.isActive ?? true,
      isFeatured: input.isFeatured ?? false,
      sortOrder: input.sortOrder ?? 0,
      currency,
    });
    return toPublicPlan(plan);
  }

  async updatePlan(planId: string, body: unknown): Promise<PublicPlan> {
    const existing = await this.platformRepository.findPlanById(planId);
    if (!existing) throw new NotFoundError("Plan not found");

    const input = parsePlanInput(body, true);
    // The code is stored on users and payments, so it can't change once sold.
    if (input.code && input.code !== existing.code) {
      if (await this.platformRepository.countPaymentsForPlan(existing.code)) {
        throw new BadRequestError("This plan already has payments, so its code can't be changed");
      }
      if (await this.platformRepository.findPlanByCode(input.code)) {
        throw new BadRequestError(`A plan with code "${input.code}" already exists`);
      }
    }
    const updated = await this.platformRepository.updatePlan(planId, input);
    if (!updated) throw new NotFoundError("Plan not found");
    return toPublicPlan(updated);
  }

  /** Plans with payment history are archived (hidden) instead of deleted. */
  async deletePlan(planId: string): Promise<{ archived: boolean }> {
    const existing = await this.platformRepository.findPlanById(planId);
    if (!existing) throw new NotFoundError("Plan not found");
    if (await this.platformRepository.countPaymentsForPlan(existing.code)) {
      await this.platformRepository.updatePlan(planId, { isActive: false });
      return { archived: true };
    }
    await this.platformRepository.deletePlan(planId);
    return { archived: false };
  }

  // ----------------------------------------------------------- payments

  /** Creates a Stripe PaymentIntent for a plan and records it as a pending payment. */
  async createPaymentIntent(userId: string, planCode: unknown): Promise<{ clientSecret: string; plan: PublicPlan }> {
    const settings = await this.settingsService.getSettings();
    if (!settings.subscription.enabled) throw new BadRequestError("Subscriptions are currently unavailable");
    if (typeof planCode !== "string" || !planCode.trim()) throw new BadRequestError("Please choose a valid plan");

    const plan = await this.platformRepository.findPlanByCode(planCode.trim().toLowerCase());
    if (!plan || !plan.isActive) throw new BadRequestError("This plan is no longer available");

    const user = await this.subscriptionRepository.findUser(userId);
    if (!user) throw new NotFoundError("User not found");
    if (user.role === "admin") throw new ForbiddenError("Admins do not need a subscription");

    const intent = await stripe.paymentIntents.create({
      amount: Math.round(plan.price * 100),
      currency: plan.currency,
      automatic_payment_methods: { enabled: true },
      description: `${settings.general.siteName} ${plan.name}`,
      receipt_email: user.email,
      metadata: { kind: SUBSCRIPTION_PAYMENT_KIND, userId, plan: plan.code },
    });

    if (!intent.client_secret) throw new Error("Stripe did not return a client secret");

    // Price and duration are captured on the payment, so later plan edits
    // never change what this customer bought.
    await this.subscriptionRepository.createPayment({
      userId,
      plan: plan.code,
      planName: plan.name,
      durationDays: plan.durationDays,
      amount: plan.price,
      currency: plan.currency,
      paymentIntentId: intent.id,
    });

    return { clientSecret: intent.client_secret, plan: toPublicPlan(plan) };
  }

  /**
   * Called by the client right after payment. Verifies with Stripe instead of
   * trusting the client, so it is safe even without webhooks configured.
   */
  async confirmPayment(userId: string, paymentIntentId: unknown): Promise<SubscriptionStatus> {
    if (typeof paymentIntentId !== "string" || !paymentIntentId.startsWith("pi_")) {
      throw new BadRequestError("Invalid payment reference");
    }

    const payment = await this.subscriptionRepository.findPaymentByIntent(paymentIntentId);
    if (!payment || payment.userId.toString() !== userId) throw new NotFoundError("Payment not found");

    const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
    await this.handlePaymentIntent(intent);

    return this.getStatus(userId);
  }

  /** Shared by the webhook and confirmPayment. Safe to call more than once. */
  async handlePaymentIntent(intent: Stripe.PaymentIntent): Promise<void> {
    if (intent.metadata?.kind !== SUBSCRIPTION_PAYMENT_KIND) return;

    if (intent.status === "canceled" || intent.status === "requires_payment_method") {
      await this.subscriptionRepository.markPaymentFailed(intent.id);
      return;
    }
    if (intent.status !== "succeeded") return;

    const payment = await this.subscriptionRepository.claimPendingPayment(intent.id);
    if (!payment) return; // already activated

    const userId = payment.userId.toString();
    const user = await this.subscriptionRepository.findUser(userId);
    const now = new Date();

    let durationDays = payment.durationDays;
    if (!durationDays) durationDays = (await this.platformRepository.findPlanByCode(payment.plan))?.durationDays ?? 30;

    const { periodStart, periodEnd } = nextBillingPeriod(user?.subscription?.currentPeriodEnd, durationDays, now);
    await this.subscriptionRepository.setPaymentPeriod(payment._id, periodStart, periodEnd);
    await this.subscriptionRepository.updateUserSubscription(userId, {
      plan: payment.plan,
      planName: payment.planName ?? payment.plan,
      startedAt: hasActiveSubscription(user) ? user?.subscription?.startedAt ?? now : now,
      currentPeriodEnd: periodEnd,
    });
  }
}

export default SubscriptionService;
