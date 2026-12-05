import { inject, injectable } from "tsyringe";
import { Types } from "mongoose";

import { isAiConfigured } from "../../config/ai";
import { AiUsageModel } from "../../models/aiUsageModel";
import UserModel from "../../models/userModel";
import SettingsService from "../platform/settingsService";
import { PlatformSettings } from "../../models/platformSettingsModel";
import { BadRequestError, ForbiddenError } from "../../utils/error";
import { AiLimitError, AiUnavailableError } from "./aiErrors";
import { completeChat } from "./aiCompletion";
import {
  buildChatTranscript,
  clean,
  extractJsonArray,
  sanitizeHistory,
  Tone,
  TONES,
} from "./aiText";
import {
  assistantSystemPrompt,
  bioDetails,
  bioSystemPrompt,
  eventDetails,
  eventSystemPrompt,
  postRequest,
  postSystemPrompt,
  SMART_REPLIES_SYSTEM_PROMPT,
} from "./aiPrompts";

export { describeProviderError } from "./aiErrors";
export { stripReasoning, extractJsonArray } from "./aiText";
export type { AssistantMessage } from "./aiText";

export type AiFeature = "assistant" | "postWriter" | "smartReplies" | "eventWriter" | "profileWriter";

const today = (): string => new Date().toISOString().slice(0, 10);

@injectable()
class AiService {
  constructor(@inject("SettingsService") private readonly settingsService: SettingsService) {}

  /** Throws when AI is off globally, the feature is off, or the user hit the daily limit. */
  private async guard(userId: string, feature: AiFeature): Promise<PlatformSettings> {
    const settings = await this.settingsService.getSettings();
    if (!isAiConfigured()) throw new AiUnavailableError("AI features have not been configured yet.");
    if (!settings.ai.enabled || !settings.ai[feature]) {
      throw new ForbiddenError("This AI feature is currently turned off.");
    }

    const limit = settings.ai.dailyLimitPerUser;
    const usage = await AiUsageModel.findOneAndUpdate(
      { userId: new Types.ObjectId(userId), day: today() },
      { $inc: { count: 1 } },
      { upsert: true, new: true }
    );
    if (limit > 0 && usage.count > limit) throw new AiLimitError(limit);
    return settings;
  }

  async getUsage(userId: string): Promise<{ used: number; limit: number }> {
    const settings = await this.settingsService.getSettings();
    const usage = await AiUsageModel.findOne({
      userId: new Types.ObjectId(userId),
      day: today(),
    }).lean();
    return { used: usage?.count ?? 0, limit: settings.ai.dailyLimitPerUser };
  }

  /** Requests made today across all users, for the admin dashboard. */
  async getTodayTotal(): Promise<number> {
    const [row] = await AiUsageModel.aggregate<{ total: number }>([
      { $match: { day: today() } },
      { $group: { _id: null, total: { $sum: "$count" } } },
    ]);
    return row?.total ?? 0;
  }

  /** General-purpose in-app assistant (fundraising, pitching, networking, using the platform). */
  async assistant(userId: string, history: unknown): Promise<string> {
    if (!Array.isArray(history) || history.length === 0) {
      throw new BadRequestError("Send at least one message");
    }
    const messages = sanitizeHistory(history);
    if (messages.at(-1)?.role !== "user") {
      throw new BadRequestError("The last message must come from you");
    }

    const settings = await this.guard(userId, "assistant");
    const user = await UserModel.findById(userId).select("name role profession").lean();
    const system = assistantSystemPrompt(settings.general.siteName, user);
    return completeChat(system, messages, { maxTokens: 700 });
  }

  /** Drafts or improves a feed post. */
  async writePost(
    userId: string,
    body: { prompt?: unknown; draft?: unknown; tone?: unknown }
  ): Promise<string> {
    const prompt = clean(body.prompt, 1000);
    const draft = clean(body.draft, 3000);
    if (!prompt && !draft) {
      throw new BadRequestError("Describe what you want to post, or write a draft to improve");
    }
    const tone: Tone = TONES.includes(body.tone as Tone) ? (body.tone as Tone) : "professional";

    const settings = await this.guard(userId, "postWriter");
    return completeChat(
      postSystemPrompt(settings.general.siteName, tone),
      [{ role: "user", content: postRequest(prompt, draft) }],
      { maxTokens: 450 }
    );
  }

  /** Writes an event description from a few details. */
  async writeEventDescription(
    userId: string,
    body: { title?: unknown; type?: unknown; city?: unknown; notes?: unknown }
  ): Promise<string> {
    const title = clean(body.title, 120);
    if (!title) throw new BadRequestError("Add an event title first");
    const settings = await this.guard(userId, "eventWriter");
    return completeChat(
      eventSystemPrompt(settings.general.siteName),
      [{ role: "user", content: eventDetails(title, body) }],
      { maxTokens: 400 }
    );
  }

  /** Writes or polishes a profile bio. */
  async writeBio(userId: string, body: { notes?: unknown; draft?: unknown }): Promise<string> {
    const settings = await this.guard(userId, "profileWriter");
    const user = await UserModel.findById(userId).select("name role profession interests").lean();
    const bio = await completeChat(
      bioSystemPrompt(settings.general.siteName),
      [{ role: "user", content: bioDetails(user, body) }],
      { maxTokens: 160 }
    );
    return bio.replace(/^["']|["']$/g, "").slice(0, 300);
  }

  /** Suggests up to three short replies for a chat thread. */
  async smartReplies(userId: string, body: { messages?: unknown }): Promise<string[]> {
    if (!Array.isArray(body.messages) || body.messages.length === 0) return [];
    const transcript = buildChatTranscript(body.messages);
    if (!transcript) return [];

    await this.guard(userId, "smartReplies");
    const reply = await completeChat(
      SMART_REPLIES_SYSTEM_PROMPT,
      [{ role: "user", content: transcript }],
      { maxTokens: 150, temperature: 0.6 }
    );
    return extractJsonArray(reply)
      .map((text) => text.trim().slice(0, 80))
      .filter(Boolean)
      .slice(0, 3);
  }
}

export default AiService;
