import { inject, injectable } from "tsyringe";
import Stripe from "stripe";

import stripe from "../../config/stripe";
import SubscriptionRepository from "../../repositories/subscription/subscriptionRepository";
import PlatformRepository, { PlanInput } from "../../repositories/platform/platformRepository";
import SettingsService from "../platform/settingsService";
import { IUser } from "../../interfaces/IUser";
import { ISubscriptionPlan } from "../../models/subscriptionPlanModel";
import { PLAN_CODE_PATTERN, SUBSCRIPTION_PAYMENT_KIND } from "../../constants/subscription";
import { BadRequestError, ForbiddenError, NotFoundError } from "../../utils/error";

const DAY_MS = 24 * 60 * 60 * 1000;

export interface SubscriptionStatus {
  plan: string;
  planName: string | null;
  isActive: boolean;
  currentPeriodEnd: Date | null;
  freeInvestorConnectionLimit: number;
}

export interface PublicPlan {
  id: string;
  code: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  durationDays: number;
  features: string[];
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
}

/** True when the user has a paid plan that has not expired yet. */
export const hasActiveSubscription = (user: Pick<IUser, "subscription"> | null | undefined, now = new Date()): boolean => {
  const end = user?.subscription?.currentPeriodEnd;
  return Boolean(user?.subscription?.plan && user.subscription.plan !== "free" && end && new Date(end).getTime() > now.getTime());
};

export const describeSubscription = (
  user: Pick<IUser, "subscription"> | null,
  freeInvestorConnectionLimit: number
): SubscriptionStatus => {
  const isActive = hasActiveSubscription(user);
  return {
    plan: isActive ? user?.subscription?.plan ?? "free" : "free",
    planName: isActive ? user?.subscription?.planName ?? null : null,
    isActive,
    currentPeriodEnd: isActive ? user?.subscription?.currentPeriodEnd ?? null : null,
    freeInvestorConnectionLimit,
  };
};

export const toPublicPlan = (plan: ISubscriptionPlan): PublicPlan => ({
  id: plan._id.toString(),
  code: plan.code,
  name: plan.name,
  description: plan.description ?? "",
  price: plan.price,
  currency: plan.currency,
  durationDays: plan.durationDays,
  features: plan.features ?? [],
  isFeatured: Boolean(plan.isFeatured),
  isActive: Boolean(plan.isActive),
  sortOrder: plan.sortOrder ?? 0,
});

/** Validates an admin plan payload. `partial` allows updates that only touch some fields. */
export const parsePlanInput = (body: unknown, partial = false): Partial<PlanInput> => {
  if (!body || typeof body !== "object") throw new BadRequestError("Plan details are required");
  const input = body as Record<string, unknown>;
  const result: Partial<PlanInput> = {};
  const required = (key: string) => !partial || input[key] !== undefined;

  if (required("code")) {
    const code = typeof input.code === "string" ? input.code.trim().toLowerCase() : "";
    if (!PLAN_CODE_PATTERN.test(code)) {
      throw new BadRequestError("Plan code must be 2–40 lowercase letters, numbers or dashes (e.g. quarterly)");
    }
    if (code === "free") throw new BadRequestError('"free" is reserved');
    result.code = code;
  }
  if (required("name")) {
    const name = typeof input.name === "string" ? input.name.trim() : "";
    if (name.length < 2 || name.length > 60) throw new BadRequestError("Plan name must be 2–60 characters");
    result.name = name;
  }
  if (input.description !== undefined) {
    if (typeof input.description !== "string" || input.description.length > 240) {
      throw new BadRequestError("Description must be at most 240 characters");
    }
    result.description = input.description.trim();
  }
  if (required("price")) {
    const price = Number(input.price);
    if (!Number.isFinite(price) || price < 1 || price > 1_000_000) throw new BadRequestError("Price must be between 1 and 1,000,000");
    result.price = Math.round(price * 100) / 100;
  }
  if (required("durationDays")) {
    const days = Number(input.durationDays);
    if (!Number.isInteger(days) || days < 1 || days > 3650) throw new BadRequestError("Duration must be 1–3650 days");
    result.durationDays = days;
  }
  if (input.features !== undefined) {
    if (!Array.isArray(input.features)) throw new BadRequestError("Features must be a list");
    result.features = input.features
      .filter((feature): feature is string => typeof feature === "string")
      .map((feature) => feature.trim())
      .filter(Boolean)
      .slice(0, 12)
      .map((feature) => feature.slice(0, 120));
  }
  for (const flag of ["isActive", "isFeatured"] as const) {
    if (input[flag] !== undefined) {
      if (typeof input[flag] !== "boolean") throw new BadRequestError(`${flag} must be true or false`);
      result[flag] = input[flag] as boolean;
    }
  }
  if (input.sortOrder !== undefined) {
    const order = Number(input.sortOrder);
    if (!Number.isInteger(order)) throw new BadRequestError("Sort order must be a whole number");
    result.sortOrder = order;
  }
  return result;
};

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

    // Renewing early extends the current period instead of overwriting it.
    const currentEnd = user?.subscription?.currentPeriodEnd ? new Date(user.subscription.currentPeriodEnd) : null;
    const periodStart = currentEnd && currentEnd.getTime() > now.getTime() ? currentEnd : now;
    const periodEnd = new Date(periodStart.getTime() + durationDays * DAY_MS);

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
