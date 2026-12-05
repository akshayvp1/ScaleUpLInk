import type { SubscriptionPlan } from "../services/platform/platformService";

/** "month", "year", "3 months", "45 days" … for a plan duration. */
export function durationLabel(days: number): string {
  if (days === 30 || days === 31) return "month";
  if (days === 365 || days === 366) return "year";
  if (days % 365 === 0) return `${days / 365} years`;
  if (days % 30 === 0) return `${days / 30} months`;
  if (days % 7 === 0) return days === 7 ? "week" : `${days / 7} weeks`;
  return `${days} days`;
}

export const pricePerMonth = (plan: Pick<SubscriptionPlan, "price" | "durationDays">) => (plan.price / plan.durationDays) * 30;

/** Percentage saved per day compared with the most expensive-per-day plan. */
export function savingsPercent(plan: SubscriptionPlan, plans: SubscriptionPlan[]): number {
  const worst = Math.max(...plans.map((item) => item.price / item.durationDays));
  const own = plan.price / plan.durationDays;
  if (!Number.isFinite(worst) || worst <= 0 || own >= worst) return 0;
  return Math.round((1 - own / worst) * 100);
}

export const cheapestMonthly = (plans: SubscriptionPlan[]) =>
  plans.length ? Math.min(...plans.map((plan) => pricePerMonth(plan))) : null;
