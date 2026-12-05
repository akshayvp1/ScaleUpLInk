import { aiClient, aiModel } from "../../config/ai";
import { AppError } from "../../utils/error";
import { AiUnavailableError, describeProviderError } from "./aiErrors";
import { AssistantMessage, stripReasoning } from "./aiText";

/**
 * Reasoning models (e.g. OpenCode's Big Pickle) spend output tokens on hidden
 * reasoning before the answer; without headroom short answers come back empty.
 * Prompts already limit answer length, so the larger cap is only a ceiling.
 */
const REASONING_TOKEN_RESERVE = 2048;

export interface CompletionOptions {
  maxTokens?: number;
  temperature?: number;
}

/** Sends one chat completion to the configured provider and returns the cleaned answer. */
export async function completeChat(
  system: string,
  messages: AssistantMessage[],
  { maxTokens = 600, temperature = 0.7 }: CompletionOptions = {}
): Promise<string> {
  if (!aiClient) throw new AiUnavailableError();
  try {
    const response = await aiClient.chat.completions.create({
      model: aiModel,
      temperature,
      max_tokens: maxTokens + REASONING_TOKEN_RESERVE,
      // GPT-OSS models (Groq) think less on "low": faster replies, fewer tokens against free-tier limits.
      ...(/^openai\/gpt-oss/.test(aiModel) ? { reasoning_effort: "low" as const } : {}),
      messages: [{ role: "system", content: system }, ...messages],
    });
    const text = stripReasoning(response.choices[0]?.message?.content ?? "");
    if (!text) throw new AiUnavailableError("The AI returned an empty answer. Please try again.");
    return text;
  } catch (error) {
    if (error instanceof AppError) throw error;
    const status = (error as { status?: number }).status;
    console.error(
      "[ai] Provider request failed:",
      status ?? "",
      error instanceof Error ? error.message : error
    );
    throw new AiUnavailableError(describeProviderError(error));
  }
}
