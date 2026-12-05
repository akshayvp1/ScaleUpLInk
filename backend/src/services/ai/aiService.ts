import { inject, injectable } from "tsyringe";
import { Types } from "mongoose";

import { aiClient, aiModel, aiProviderName, isAiConfigured } from "../../config/ai";
import { AiUsageModel } from "../../models/aiUsageModel";
import UserModel from "../../models/userModel";
import SettingsService from "../platform/settingsService";
import { PlatformSettings } from "../../models/platformSettingsModel";
import { AppError, BadRequestError, ForbiddenError } from "../../utils/error";

export type AiFeature = "assistant" | "postWriter" | "smartReplies" | "eventWriter" | "profileWriter";

export interface AssistantMessage {
  role: "user" | "assistant";
  content: string;
}

const MAX_HISTORY = 16;
const MAX_INPUT_CHARS = 4000;

const TONES = ["professional", "friendly", "inspiring", "concise", "bold"] as const;
type Tone = (typeof TONES)[number];

const clean = (value: unknown, max = MAX_INPUT_CHARS): string =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const platformPrimer = (siteName: string) =>
  `${siteName} is a professional network (similar to LinkedIn) where entrepreneurs and investors connect. ` +
  "Members share posts and stories (text, images, video), connect with each other, chat, share pitch decks, " +
  "ask for funding, host and book events, and read startup news. Entrepreneurs on the free plan can connect " +
  "with a limited number of investors; Premium removes that limit.";

/**
 * Reasoning models (e.g. OpenCode's Big Pickle) spend output tokens on hidden
 * reasoning before the answer; without headroom short answers come back empty.
 * Prompts already limit answer length, so the larger cap is only a ceiling.
 */
const REASONING_TOKEN_RESERVE = 2048;

/** Removes <think>…</think> blocks some reasoning models put in the answer. */
export const stripReasoning = (text: string): string => text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();

/** Maps a provider failure to a message admins and members can act on. Never includes the key. */
export function describeProviderError(error: unknown, provider = aiProviderName): string {
  const err = error as { status?: number; message?: string; error?: { type?: string; code?: string; message?: string } };
  const status = err?.status;
  const detail = [err?.error?.type, err?.error?.code, err?.error?.message, err?.message].filter(Boolean).join(" ").toLowerCase();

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

class AiUnavailableError extends AppError {
  constructor(message = "The AI assistant is unavailable right now. Please try again shortly.") {
    super(message, 503, "error");
  }
}

class AiLimitError extends AppError {
  constructor(limit: number) {
    super(`You've reached today's limit of ${limit} AI requests. It resets at midnight UTC.`, 429, "fail");
  }
}

/** Pulls the first JSON array out of a model reply (models sometimes wrap it in prose or code fences). */
export const extractJsonArray = (text: string): string[] => {
  const match = text.match(/\[[\s\S]*\]/);
  if (!match) return [];
  try {
    const parsed: unknown = JSON.parse(match[0]);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
};

@injectable()
class AiService {
  constructor(@inject("SettingsService") private readonly settingsService: SettingsService) {}

  /** Throws when AI is off globally, the feature is off, or the user hit the daily limit. */
  private async guard(userId: string, feature: AiFeature): Promise<PlatformSettings> {
    const settings = await this.settingsService.getSettings();
    if (!isAiConfigured()) throw new AiUnavailableError("AI features have not been configured yet.");
    if (!settings.ai.enabled || !settings.ai[feature]) throw new ForbiddenError("This AI feature is currently turned off.");

    const limit = settings.ai.dailyLimitPerUser;
    const day = new Date().toISOString().slice(0, 10);
    const usage = await AiUsageModel.findOneAndUpdate(
      { userId: new Types.ObjectId(userId), day },
      { $inc: { count: 1 } },
      { upsert: true, new: true }
    );
    if (limit > 0 && usage.count > limit) throw new AiLimitError(limit);
    return settings;
  }

  private async complete(
    system: string,
    messages: AssistantMessage[],
    { maxTokens = 600, temperature = 0.7 }: { maxTokens?: number; temperature?: number } = {}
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
      console.error("[ai] Provider request failed:", status ?? "", error instanceof Error ? error.message : error);
      throw new AiUnavailableError(describeProviderError(error));
    }
  }

  async getUsage(userId: string): Promise<{ used: number; limit: number }> {
    const settings = await this.settingsService.getSettings();
    const day = new Date().toISOString().slice(0, 10);
    const usage = await AiUsageModel.findOne({ userId: new Types.ObjectId(userId), day }).lean();
    return { used: usage?.count ?? 0, limit: settings.ai.dailyLimitPerUser };
  }

  /** Requests made today across all users, for the admin dashboard. */
  async getTodayTotal(): Promise<number> {
    const day = new Date().toISOString().slice(0, 10);
    const [row] = await AiUsageModel.aggregate<{ total: number }>([
      { $match: { day } },
      { $group: { _id: null, total: { $sum: "$count" } } },
    ]);
    return row?.total ?? 0;
  }

  /** General-purpose in-app assistant (fundraising, pitching, networking, using the platform). */
  async assistant(userId: string, history: unknown): Promise<string> {
    if (!Array.isArray(history) || history.length === 0) throw new BadRequestError("Send at least one message");
    const messages: AssistantMessage[] = history
      .slice(-MAX_HISTORY)
      .filter((item): item is AssistantMessage => {
        const message = item as AssistantMessage;
        return (message?.role === "user" || message?.role === "assistant") && typeof message.content === "string";
      })
      .map((message) => ({ role: message.role, content: clean(message.content) }))
      .filter((message) => message.content);
    if (messages.at(-1)?.role !== "user") {
      throw new BadRequestError("The last message must come from you");
    }

    const settings = await this.guard(userId, "assistant");
    const user = await UserModel.findById(userId).select("name role profession").lean();

    const system = [
      `You are the built-in AI assistant of ${settings.general.siteName}.`,
      platformPrimer(settings.general.siteName),
      user ? `You are talking to ${user.name}, who is ${user.role === "investor" ? "an investor" : "an entrepreneur"}${user.profession ? ` (${user.profession})` : ""}.` : "",
      "Help with fundraising strategy, pitch decks, startup advice, investor outreach, networking messages, event ideas, and how to use the platform.",
      "Be practical and specific. Use short paragraphs or bullet points. Keep answers under 250 words unless asked for more.",
      "Never invent facts about specific real people or companies, and don't give personalised legal or financial-investment advice.",
    ]
      .filter(Boolean)
      .join("\n");

    return this.complete(system, messages, { maxTokens: 700 });
  }

  /** Drafts or improves a feed post. */
  async writePost(userId: string, body: { prompt?: unknown; draft?: unknown; tone?: unknown }): Promise<string> {
    const prompt = clean(body.prompt, 1000);
    const draft = clean(body.draft, 3000);
    if (!prompt && !draft) throw new BadRequestError("Describe what you want to post, or write a draft to improve");
    const tone: Tone = TONES.includes(body.tone as Tone) ? (body.tone as Tone) : "professional";

    const settings = await this.guard(userId, "postWriter");
    const system = [
      `You write social posts for members of ${settings.general.siteName}. ${platformPrimer(settings.general.siteName)}`,
      `Write in a ${tone} tone, first person, 60–180 words, with short paragraphs.`,
      "End with 2–4 relevant hashtags on the last line. No emojis unless the draft already uses them.",
      "Return only the post text — no title, no quotes, no explanation.",
    ].join("\n");
    const request = draft
      ? `Improve this draft${prompt ? ` (${prompt})` : ""}:\n\n${draft}`
      : `Write a post about: ${prompt}`;
    return this.complete(system, [{ role: "user", content: request }], { maxTokens: 450 });
  }

  /** Writes an event description from a few details. */
  async writeEventDescription(
    userId: string,
    body: { title?: unknown; type?: unknown; city?: unknown; notes?: unknown }
  ): Promise<string> {
    const title = clean(body.title, 120);
    if (!title) throw new BadRequestError("Add an event title first");
    const settings = await this.guard(userId, "eventWriter");
    const system = [
      `You write event listings for ${settings.general.siteName}, a startup and investor network.`,
      "Write an engaging description of 80–160 words: what it is, who should attend, and what they will get.",
      "Plain text, no markdown headings, no made-up speakers, prices, dates or venues. Return only the description.",
    ].join("\n");
    const details = [
      `Title: ${title}`,
      clean(body.type, 40) && `Type: ${clean(body.type, 40)}`,
      clean(body.city, 80) && `City: ${clean(body.city, 80)}`,
      clean(body.notes, 1000) && `Notes from the host: ${clean(body.notes, 1000)}`,
    ]
      .filter(Boolean)
      .join("\n");
    return this.complete(system, [{ role: "user", content: details }], { maxTokens: 400 });
  }

  /** Writes or polishes a profile bio. */
  async writeBio(userId: string, body: { notes?: unknown; draft?: unknown }): Promise<string> {
    const settings = await this.guard(userId, "profileWriter");
    const user = await UserModel.findById(userId).select("name role profession interests").lean();
    const system = [
      `You write short profile bios for members of ${settings.general.siteName}.`,
      "Write 1–3 sentences (max 300 characters), first person, confident and specific. Return only the bio.",
    ].join("\n");
    const details = [
      user && `Name: ${user.name}`,
      user?.role && `Role: ${user.role}`,
      user?.profession && `Profession: ${user.profession}`,
      user?.interests?.length ? `Interests: ${user.interests.slice(0, 8).join(", ")}` : "",
      clean(body.notes, 600) && `Notes: ${clean(body.notes, 600)}`,
      clean(body.draft, 600) && `Current bio to improve: ${clean(body.draft, 600)}`,
    ]
      .filter(Boolean)
      .join("\n");
    const bio = await this.complete(system, [{ role: "user", content: details }], { maxTokens: 160 });
    return bio.replace(/^["']|["']$/g, "").slice(0, 300);
  }

  /** Suggests up to three short replies for a chat thread. */
  async smartReplies(userId: string, body: { messages?: unknown }): Promise<string[]> {
    if (!Array.isArray(body.messages) || body.messages.length === 0) return [];
    const transcript = body.messages
      .slice(-8)
      .map((item) => {
        const message = item as { fromMe?: unknown; text?: unknown };
        const text = clean(message.text, 500);
        return text ? `${message.fromMe ? "Me" : "Them"}: ${text}` : "";
      })
      .filter(Boolean)
      .join("\n");
    if (!transcript) return [];

    await this.guard(userId, "smartReplies");
    const system = [
      "You suggest quick replies for a professional chat between entrepreneurs and investors.",
      'Reply with a JSON array of exactly 3 distinct short replies (each under 60 characters) that "Me" could send next.',
      "Match the language of the conversation. Output only the JSON array.",
    ].join("\n");
    const reply = await this.complete(system, [{ role: "user", content: transcript }], { maxTokens: 150, temperature: 0.6 });
    return extractJsonArray(reply)
      .map((text) => text.trim().slice(0, 80))
      .filter(Boolean)
      .slice(0, 3);
  }
}

export default AiService;
