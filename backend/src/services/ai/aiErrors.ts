import { aiModel, aiProviderName } from "../../config/ai";
import { AppError } from "../../utils/error";

/** Maps a provider failure to a message admins and members can act on. Never includes the key. */
export function describeProviderError(error: unknown, provider = aiProviderName): string {
  const err = error as {
    status?: number;
    message?: string;
    error?: { type?: string; code?: string; message?: string };
  };
  const status = err?.status;
  const detail = [err?.error?.type, err?.error?.code, err?.error?.message, err?.message]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (status === 401 || status === 403) {
    return `${provider} rejected the API key. Check AI_API_KEY, and that AI_BASE_URL points to the provider that issued it.`;
  }
  if (/freeusagelimit|free usage limit|insufficient_quota|quota|billing|credit/.test(detail)) {
    return `${provider} won't serve this key: its free usage limit or quota is used up. Add credit/upgrade the plan, or switch to another provider.`;
  }
  if (status === 404 || /model_not_found|model not found|does not exist|unknown model/.test(detail)) {
    return `The AI model "${aiModel}" isn't available from ${provider}. Check AI_MODEL.`;
  }
  if (status === 429) return "The AI provider is busy. Please try again in a minute.";
  return "The AI assistant is unavailable right now. Please try again shortly.";
}

export class AiUnavailableError extends AppError {
  constructor(message = "The AI assistant is unavailable right now. Please try again shortly.") {
    super(message, 503, "error");
  }
}

export class AiLimitError extends AppError {
  constructor(limit: number) {
    super(`You've reached today's limit of ${limit} AI requests. It resets at midnight UTC.`, 429, "fail");
  }
}
