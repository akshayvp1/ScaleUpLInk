import OpenAI from "openai";

/**
 * AI provider configuration. Works with any OpenAI-compatible chat
 * completions API (OpenAI, OpenCode Zen, OpenRouter, Groq, Gemini, local
 * gateways…). Keys live only in the backend `.env`, never in the frontend.
 *
 *   AI_API_KEY   – required to enable AI features
 *   AI_BASE_URL  – the provider's OpenAI-compatible endpoint. When empty it is
 *                  inferred from the key prefix (see KEY_PREFIX_PROVIDERS),
 *                  otherwise OpenAI is used.
 *   AI_MODEL     – optional; defaults to the provider's default model
 */
interface ProviderPreset {
  name: string;
  baseURL: string;
  defaultModel: string;
  /** AI_MODEL values that belong to this provider; anything else uses defaultModel. */
  modelPattern?: RegExp;
}

const OPENAI: ProviderPreset = { name: "OpenAI", baseURL: "https://api.openai.com/v1", defaultModel: "gpt-4o-mini" };

/**
 * Keys from these providers are rejected by OpenAI (HTTP 401), so sending them
 * to the default endpoint can never work: route them to their own provider.
 */
const GEMINI: ProviderPreset = {
  name: "Google Gemini",
  baseURL: "https://generativelanguage.googleapis.com/v1beta/openai",
  defaultModel: "gemini-3.5-flash-lite",
  modelPattern: /^(models\/)?gem(ini|ma)-/i,
};

const KEY_PREFIX_PROVIDERS: Array<{ prefix: string; preset: ProviderPreset }> = [
  { prefix: "oc_", preset: { name: "OpenCode Zen", baseURL: "https://opencode.ai/zen/v1", defaultModel: "big-pickle" } },
  { prefix: "sk-or-", preset: { name: "OpenRouter", baseURL: "https://openrouter.ai/api/v1", defaultModel: "openrouter/auto" } },
  { prefix: "gsk_", preset: { name: "Groq", baseURL: "https://api.groq.com/openai/v1", defaultModel: "openai/gpt-oss-120b" } },
  // Google AI Studio keys: classic "AIza…" and the newer "AQ.…" format.
  { prefix: "AIza", preset: GEMINI },
  { prefix: "AQ.", preset: GEMINI },
];

const KNOWN_HOSTS: Record<string, string> = {
  "opencode.ai": "OpenCode Zen",
  "openrouter.ai": "OpenRouter",
  "api.groq.com": "Groq",
  "generativelanguage.googleapis.com": "Google Gemini",
  "api.openai.com": "OpenAI",
};

const AI_TIMEOUT_MS = 60_000;

/** Trims whitespace, wrapping quotes and an accidentally pasted "NAME=" prefix. */
export const cleanEnvValue = (name: string, raw: string | undefined): string | undefined =>
  raw
    ?.trim()
    .replace(new RegExp(`^${name}\\s*=\\s*`), "")
    .replace(/^["']|["']$/g, "")
    .trim() || undefined;

const hostOf = (url: string): string => {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
};

const apiKey = cleanEnvValue("AI_API_KEY", process.env.AI_API_KEY);
const configuredBaseURL = cleanEnvValue("AI_BASE_URL", process.env.AI_BASE_URL)?.replace(/\/+$/, "");
const configuredModel = cleanEnvValue("AI_MODEL", process.env.AI_MODEL);
const inferred = apiKey ? KEY_PREFIX_PROVIDERS.find((entry) => apiKey.startsWith(entry.prefix))?.preset : undefined;

// A key that clearly belongs to one provider never works against another
// provider's endpoint (e.g. a Gemini key with a leftover Groq AI_BASE_URL),
// so the key wins and the mismatched URL and model are ignored.
const configuredProvider = configuredBaseURL ? KNOWN_HOSTS[hostOf(configuredBaseURL)] : undefined;
const mismatch = Boolean(inferred && configuredProvider && configuredProvider !== inferred.name);
const explicitBaseURL = mismatch ? undefined : configuredBaseURL;

const baseURL = explicitBaseURL ?? inferred?.baseURL ?? OPENAI.baseURL;
const hostName = hostOf(baseURL);

/** Human-readable provider name, shown to admins (never includes the key). */
export const aiProviderName = KNOWN_HOSTS[hostName] ?? inferred?.name ?? hostName;

const modelFits = (model: string): boolean =>
  !mismatch && (!inferred?.modelPattern || inferred.modelPattern.test(model));

export const aiModel =
  (configuredModel && modelFits(configuredModel) ? configuredModel : undefined) ||
  inferred?.defaultModel ||
  OPENAI.defaultModel;

export const aiClient: OpenAI | null = apiKey
  ? new OpenAI({ apiKey, baseURL, timeout: AI_TIMEOUT_MS, maxRetries: 1 })
  : null;

export const isAiConfigured = (): boolean => aiClient !== null;

if (!aiClient) {
  console.warn("[ai] AI_API_KEY is not set — AI features are disabled.");
} else {
  if (mismatch && inferred) {
    console.warn(
      `[ai] AI_BASE_URL points to ${configuredProvider}, but AI_API_KEY is a ${inferred.name} key. Using ${inferred.name}; fix or remove AI_BASE_URL.`
    );
  } else if (!explicitBaseURL && inferred) {
    console.info(`[ai] AI_BASE_URL is empty; using ${inferred.name} (${inferred.baseURL}) based on the key type.`);
  }
  if (hostName === "api.openai.com" && apiKey && !apiKey.startsWith("sk-")) {
    console.warn("[ai] This key does not look like an OpenAI key. Set AI_BASE_URL to your provider's OpenAI-compatible endpoint.");
  }
  console.info(`[ai] Provider: ${aiProviderName}, model: ${aiModel}`);
}
