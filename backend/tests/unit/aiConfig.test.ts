import { afterEach, describe, expect, it, vi } from "vitest";

const loadConfig = async (env: Record<string, string | undefined>) => {
  vi.resetModules();
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value ?? "");
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  return import("../../src/config/ai");
};

const GEMINI_KEY = "AQ.test-key-not-real";

describe("AI provider config", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("detects Gemini from the key when AI_BASE_URL is empty", async () => {
    const config = await loadConfig({ AI_API_KEY: GEMINI_KEY, AI_BASE_URL: "", AI_MODEL: "" });
    expect(config.aiProviderName).toBe("Google Gemini");
    expect(config.aiModel).toBe("gemini-3.5-flash-lite");
  });

  it("uses the key's provider when AI_BASE_URL and AI_MODEL are left over from Groq", async () => {
    const config = await loadConfig({
      AI_API_KEY: GEMINI_KEY,
      AI_BASE_URL: "https://api.groq.com/openai/v1",
      AI_MODEL: "openai/gpt-oss-120b",
    });
    expect(config.aiProviderName).toBe("Google Gemini");
    expect(config.aiModel).toBe("gemini-3.5-flash-lite");
    expect(config.aiClient?.baseURL).toBe("https://generativelanguage.googleapis.com/v1beta/openai");
  });

  it("ignores a non-Gemini model name for a Gemini key", async () => {
    const config = await loadConfig({ AI_API_KEY: GEMINI_KEY, AI_BASE_URL: "", AI_MODEL: "llama-3.3-70b" });
    expect(config.aiModel).toBe("gemini-3.5-flash-lite");
  });

  it("keeps a valid Gemini model the admin chose", async () => {
    const config = await loadConfig({ AI_API_KEY: GEMINI_KEY, AI_BASE_URL: "", AI_MODEL: "gemini-flash-latest" });
    expect(config.aiModel).toBe("gemini-flash-latest");
  });

  it("cleans quotes and a pasted NAME= prefix from values", async () => {
    const config = await loadConfig({ AI_API_KEY: `AI_API_KEY="${GEMINI_KEY}"`, AI_BASE_URL: "", AI_MODEL: "" });
    expect(config.aiClient?.apiKey).toBe(GEMINI_KEY);
  });
});
