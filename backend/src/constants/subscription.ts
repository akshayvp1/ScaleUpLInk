/**
 * Subscription plans and limits are managed by admins and stored in MongoDB
 * (see SubscriptionPlanModel / PlatformSettingsModel). The values below are
 * only used to seed an empty database on first start.
 */

export interface SeedPlan {
  code: string;
  name: string;
  description: string;
  price: number;
  durationDays: number;
  features: string[];
  isFeatured: boolean;
  sortOrder: number;
}

export const DEFAULT_PLANS: SeedPlan[] = [
  {
    code: "monthly",
    name: "Premium Monthly",
    description: "Flexible month-to-month access.",
    price: 199,
    durationDays: 30,
    features: ["Unlimited investor connections", "Premium badge on your profile", "Priority in investor search"],
    isFeatured: false,
    sortOrder: 1,
  },
  {
    code: "yearly",
    name: "Premium Yearly",
    description: "Best value — save over 55% compared with monthly.",
    price: 999,
    durationDays: 365,
    features: ["Everything in Monthly", "Unlimited investor connections", "Premium badge on your profile"],
    isFeatured: true,
    sortOrder: 2,
  },
];

export const DEFAULT_FREE_INVESTOR_CONNECTION_LIMIT = 1;

export const SUBSCRIPTION_PAYMENT_KIND = "subscription";

/** Plan codes are URL-safe slugs: lowercase letters, digits and dashes. */
export const PLAN_CODE_PATTERN = /^[a-z0-9][a-z0-9-]{1,39}$/;
