import "reflect-metadata";
import { describe, expect, it } from "vitest";
import { applySettingsPatch } from "../../src/services/platform/settingsService";
import { DEFAULT_PLATFORM_SETTINGS } from "../../src/models/platformSettingsModel";

describe("platform settings validation", () => {
  const base = structuredClone(DEFAULT_PLATFORM_SETTINGS);

  it("applies valid changes and ignores unknown keys", () => {
    const next = applySettingsPatch(base, {
      subscription: { freeInvestorConnectionLimit: 3, currency: "INR" },
      ai: { enabled: false },
      unknown: { x: 1 },
      general: { siteName: "  ScaleUp  ", hacker: true },
    });
    expect(next.subscription.freeInvestorConnectionLimit).toBe(3);
    expect(next.subscription.currency).toBe("inr");
    expect(next.ai.enabled).toBe(false);
    expect(next.general.siteName).toBe("ScaleUp");
    expect(next).not.toHaveProperty("unknown");
    expect(base.ai.enabled).toBe(true); // input is not mutated
  });

  it("rejects wrong types and out-of-range numbers", () => {
    expect(() => applySettingsPatch(base, { ai: { enabled: "yes" } })).toThrow(/true or false/);
    expect(() => applySettingsPatch(base, { uploads: { maxVideoMb: 5000 } })).toThrow(/between/);
    expect(() => applySettingsPatch(base, { subscription: { currency: "rupees" } })).toThrow(/currency/i);
    expect(() => applySettingsPatch(base, { subscription: { currency: "r1s" } })).toThrow(/Currency/);
    expect(() => applySettingsPatch(base, { general: { supportEmail: "nope" } })).toThrow(/email/);
  });
});
