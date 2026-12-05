/** Pure text helpers shared by the AI features. No I/O, no provider imports. */

export interface AssistantMessage {
  role: "user" | "assistant";
  content: string;
}

export const MAX_HISTORY = 16;
const MAX_INPUT_CHARS = 4000;

export const TONES = ["professional", "friendly", "inspiring", "concise", "bold"] as const;
export type Tone = (typeof TONES)[number];

/** Trims a user-supplied value to a string of at most `max` chars ("" for non-strings). */
export const clean = (value: unknown, max = MAX_INPUT_CHARS): string =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

/** One-paragraph description of the platform, prepended to several prompts. */
export const platformPrimer = (siteName: string): string =>
  `${siteName} is a professional network (similar to LinkedIn) where entrepreneurs and investors connect. ` +
  "Members share posts and stories (text, images, video), connect with each other, chat, share pitch decks, " +
  "ask for funding, host and book events, and read startup news. Entrepreneurs on the free plan can connect " +
  "with a limited number of investors; Premium removes that limit.";

/** Removes <think>…</think> blocks some reasoning models put in the answer. */
export const stripReasoning = (text: string): string =>
  text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();

/** Pulls the first JSON array out of a model reply (models sometimes wrap it in prose or code fences). */
export const extractJsonArray = (text: string): string[] => {
  const match = text.match(/\[[\s\S]*\]/);
  if (!match) return [];
  try {
    const parsed: unknown = JSON.parse(match[0]);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
};

/** Keeps the last MAX_HISTORY well-formed, non-empty user/assistant messages. */
export const sanitizeHistory = (history: unknown[]): AssistantMessage[] =>
  history
    .slice(-MAX_HISTORY)
    .filter((item): item is AssistantMessage => {
      const message = item as AssistantMessage;
      return (
        (message?.role === "user" || message?.role === "assistant") &&
        typeof message.content === "string"
      );
    })
    .map((message) => ({ role: message.role, content: clean(message.content) }))
    .filter((message) => message.content);

/** Renders the last 8 chat messages as a "Me:/Them:" transcript. */
export const buildChatTranscript = (messages: unknown[]): string =>
  messages
    .slice(-8)
    .map((item) => {
      const message = item as { fromMe?: unknown; text?: unknown };
      const text = clean(message.text, 500);
      return text ? `${message.fromMe ? "Me" : "Them"}: ${text}` : "";
    })
    .filter(Boolean)
    .join("\n");
