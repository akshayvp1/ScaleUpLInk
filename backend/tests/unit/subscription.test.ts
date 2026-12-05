import "reflect-metadata";
import { describe, expect, it } from "vitest";
import {
  describeSubscription,
  hasActiveSubscription,
  parsePlanInput,
} from "../../src/services/subscription/subscriptionService";
import { DEFAULT_PLANS } from "../../src/constants/subscription";

describe("subscription status", () => {
  const now = new Date("2026-06-01T00:00:00Z");

  it("seeds ₹199/month and ₹999/year plans for a new database", () => {
    expect(DEFAULT_PLANS.find((plan) => plan.code === "monthly")?.price).toBe(199);
    expect(DEFAULT_PLANS.find((plan) => plan.code === "yearly")?.price).toBe(999);
  });

  it("is active only while the period has not ended", () => {
    const active = { subscription: { plan: "monthly", currentPeriodEnd: new Date("2026-06-15T00:00:00Z") } };
    const expired = { subscription: { plan: "yearly", currentPeriodEnd: new Date("2026-05-01T00:00:00Z") } };
    expect(hasActiveSubscription(active, now)).toBe(true);
    expect(hasActiveSubscription(expired, now)).toBe(false);
    expect(hasActiveSubscription({ subscription: { plan: "free" } }, now)).toBe(false);
  });

  it("reports expired subscriptions as the free plan with the configured limit", () => {
    const expired = { subscription: { plan: "yearly", currentPeriodEnd: new Date("2020-01-01T00:00:00Z") } };
    expect(describeSubscription(expired, 3)).toMatchObject({
      plan: "free",
      isActive: false,
      currentPeriodEnd: null,
      freeInvestorConnectionLimit: 3,
    });
  });
});

describe("admin plan validation", () => {
  it("accepts a complete plan and normalises the code", () => {
    expect(
      parsePlanInput({ code: " Quarterly ", name: "Quarterly", price: "499", durationDays: 90, features: [" A ", "", 5] })
    ).toMatchObject({ code: "quarterly", name: "Quarterly", price: 499, durationDays: 90, features: ["A"] });
  });

  it("rejects bad codes, prices and durations", () => {
    expect(() => parsePlanInput({ code: "free", name: "Free", price: 1, durationDays: 1 })).toThrow(/reserved/);
    expect(() => parsePlanInput({ code: "x y", name: "Plan", price: 1, durationDays: 1 })).toThrow(/code/);
    expect(() => parsePlanInput({ code: "pro", name: "Pro", price: 0, durationDays: 30 })).toThrow(/Price/);
    expect(() => parsePlanInput({ code: "pro", name: "Pro", price: 10, durationDays: 0 })).toThrow(/Duration/);
  });

  it("allows partial updates", () => {
    expect(parsePlanInput({ price: 249 }, true)).toEqual({ price: 249 });
  });
});
