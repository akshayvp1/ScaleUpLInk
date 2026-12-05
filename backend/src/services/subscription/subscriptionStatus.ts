import { IUser } from "../../interfaces/IUser";
import { ISubscriptionPlan } from "../../models/subscriptionPlanModel";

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

const DAY_MS = 24 * 60 * 60 * 1000;

/** Renewing early extends the current period instead of overwriting it. */
export const nextBillingPeriod = (
  currentPeriodEnd: Date | string | null | undefined,
  durationDays: number,
  now = new Date()
): { periodStart: Date; periodEnd: Date } => {
  const currentEnd = currentPeriodEnd ? new Date(currentPeriodEnd) : null;
  const periodStart = currentEnd && currentEnd.getTime() > now.getTime() ? currentEnd : now;
  return { periodStart, periodEnd: new Date(periodStart.getTime() + durationDays * DAY_MS) };
};

export const toPublicPlan= (plan: ISubscriptionPlan): PublicPlan => ({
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
