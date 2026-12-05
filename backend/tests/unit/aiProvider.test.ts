import "reflect-metadata";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../src/config/ai", () => ({
  aiClient: null,
  aiModel: "big-pickle",
  aiProviderName: "OpenCode Zen",
  isAiConfigured: () => false,
}));
vi.mock("../../src/models/aiUsageModel", () => ({ AiUsageModel: {} }));
vi.mock("../../src/models/userModel", () => ({ default: {} }));
vi.mock("../../src/services/platform/settingsService", () => ({ default: class {} }));

import { describeProviderError, stripReasoning } from "../../src/services/ai/aiService";

describe("AI provider errors", () => {
  it("explains a rejected key and points at AI_BASE_URL", () => {
    const message = describeProviderError({ status: 401, message: "Incorrect API key provided" });
    expect(message).toMatch(/OpenCode Zen rejected the API key/);
    expect(message).toMatch(/AI_BASE_URL/);
  });

  it("reports OpenCode's free-usage limit instead of 'busy'", () => {
    const message = describeProviderError({
      status: 429,
      error: { type: "FreeUsageLimitError", message: "Free usage limit reached." },
    });
    expect(message).toMatch(/free usage limit or quota/);
  });

  it("reports an unknown model", () => {
    expect(describeProviderError({ status: 404, error: { code: "model_not_found" } })).toMatch(/"big-pickle" isn't available/);
  });

  it("treats a plain 429 as a temporary rate limit", () => {
    expect(describeProviderError({ status: 429, message: "Rate limit" })).toMatch(/busy/);
  });

  it("never echoes the key in messages", () => {
    const message = describeProviderError({ status: 401, message: "Incorrect API key provided: oc_sk_secret" });
    expect(message).not.toContain("oc_sk_secret");
  });
});

describe("stripReasoning", () => {
  it("removes think blocks from reasoning models", () => {
    expect(stripReasoning("<think>plan the bio</think>\nFounder building fintech.")).toBe("Founder building fintech.");
  });

  it("leaves normal answers alone", () => {
    expect(stripReasoning("  Hello there ")).toBe("Hello there");
  });
});
