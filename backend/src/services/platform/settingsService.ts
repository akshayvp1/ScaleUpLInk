import { inject, injectable } from "tsyringe";

import PlatformRepository from "../../repositories/platform/platformRepository";
import { DEFAULT_PLATFORM_SETTINGS, PlatformSettings } from "../../models/platformSettingsModel";
import { DEFAULT_FREE_INVESTOR_CONNECTION_LIMIT, DEFAULT_PLANS } from "../../constants/subscription";
import { BadRequestError } from "../../utils/error";

type Section = keyof PlatformSettings;

/** Inclusive bounds for numeric settings; anything outside is rejected. */
const NUMBER_BOUNDS: Record<string, [number, number]> = {
  "subscription.freeInvestorConnectionLimit": [0, 1000],
  "uploads.maxImageMb": [1, 50],
  "uploads.maxVideoMb": [1, 500],
  "uploads.maxFileMb": [1, 100],
  "ai.dailyLimitPerUser": [0, 10_000],
};

const STRING_LIMITS: Record<string, number> = {
  "general.siteName": 60,
  "general.supportEmail": 120,
  "general.announcement": 280,
  "subscription.currency": 3,
};

const CACHE_TTL_MS = 30_000;

/** Fills gaps in a stored document with the defaults (new settings appear automatically). */
const withDefaults = (stored: Partial<PlatformSettings> | null): PlatformSettings => {
  const result = structuredClone(DEFAULT_PLATFORM_SETTINGS);
  if (!stored) return result;
  for (const section of Object.keys(result) as Section[]) {
    const values = (stored[section] ?? {}) as Record<string, unknown>;
    const target = result[section] as Record<string, unknown>;
    for (const key of Object.keys(target)) {
      if (values[key] !== undefined && values[key] !== null && typeof values[key] === typeof target[key]) {
        target[key] = values[key];
      }
    }
  }
  return result;
};

/**
 * Validates a partial settings update against the default shape. Unknown keys
 * are ignored; values of the wrong type or out of range are rejected.
 */
export const applySettingsPatch = (current: PlatformSettings, patch: unknown): PlatformSettings => {
  if (!patch || typeof patch !== "object") throw new BadRequestError("Settings payload must be an object");
  const next = structuredClone(current);

  for (const section of Object.keys(next) as Section[]) {
    const incoming = (patch as Record<string, unknown>)[section];
    if (incoming === undefined) continue;
    if (!incoming || typeof incoming !== "object") throw new BadRequestError(`"${section}" must be an object`);

    const target = next[section] as Record<string, unknown>;
    for (const [key, value] of Object.entries(incoming as Record<string, unknown>)) {
      if (!(key in target)) continue;
      const path = `${section}.${key}`;
      const expected = typeof target[key];

      if (expected === "boolean") {
        if (typeof value !== "boolean") throw new BadRequestError(`${path} must be true or false`);
        target[key] = value;
      } else if (expected === "number") {
        const number = typeof value === "string" ? Number(value) : value;
        if (typeof number !== "number" || !Number.isFinite(number)) throw new BadRequestError(`${path} must be a number`);
        const [min, max] = NUMBER_BOUNDS[path] ?? [0, Number.MAX_SAFE_INTEGER];
        if (number < min || number > max) throw new BadRequestError(`${path} must be between ${min} and ${max}`);
        target[key] = Math.round(number);
      } else if (expected === "string") {
        if (typeof value !== "string") throw new BadRequestError(`${path} must be text`);
        const trimmed = value.trim();
        if (trimmed.length > (STRING_LIMITS[path] ?? 200)) throw new BadRequestError(`${path} is too long`);
        target[key] = trimmed;
      }
    }
  }

  if (!/^[a-z]{3}$/.test(next.subscription.currency.toLowerCase())) {
    throw new BadRequestError("Currency must be a 3-letter ISO code, e.g. INR");
  }
  next.subscription.currency = next.subscription.currency.toLowerCase();
  if (next.general.supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next.general.supportEmail)) {
    throw new BadRequestError("Support email is not valid");
  }
  if (!next.general.siteName) throw new BadRequestError("Site name is required");
  return next;
};

/** Settings that are safe to expose to every visitor. */
export type PublicSettings = Pick<PlatformSettings, "general" | "features" | "uploads"> & {
  subscription: Pick<PlatformSettings["subscription"], "enabled" | "currency" | "freeInvestorConnectionLimit">;
  ai: Omit<PlatformSettings["ai"], "dailyLimitPerUser"> & { available: boolean };
};

@injectable()
class SettingsService {
  private cache: { value: PlatformSettings; expiresAt: number } | null = null;

  constructor(@inject("PlatformRepository") private readonly platformRepository: PlatformRepository) {}

  async getSettings(): Promise<PlatformSettings> {
    if (this.cache && this.cache.expiresAt > Date.now()) return this.cache.value;
    const value = withDefaults(await this.platformRepository.getSettings());
    this.cache = { value, expiresAt: Date.now() + CACHE_TTL_MS };
    return value;
  }

  async updateSettings(patch: unknown): Promise<PlatformSettings> {
    const next = applySettingsPatch(await this.getSettings(), patch);
    await this.platformRepository.saveSettings(next);
    this.cache = { value: next, expiresAt: Date.now() + CACHE_TTL_MS };
    return next;
  }

  async getPublicSettings(aiConfigured: boolean): Promise<PublicSettings> {
    const settings = await this.getSettings();
    const { dailyLimitPerUser: _limit, ...ai } = settings.ai;
    return {
      general: settings.general,
      features: settings.features,
      uploads: settings.uploads,
      subscription: settings.subscription,
      ai: { ...ai, available: aiConfigured && ai.enabled },
    };
  }

  /** Creates default settings and plans the first time the app starts on an empty database. */
  async ensureSeeded(): Promise<void> {
    const stored = await this.platformRepository.getSettings();
    if (!stored) {
      const limit = Number.parseInt(process.env.FREE_INVESTOR_CONNECTION_LIMIT ?? "", 10);
      const initial = structuredClone(DEFAULT_PLATFORM_SETTINGS);
      initial.subscription.freeInvestorConnectionLimit =
        Number.isFinite(limit) && limit >= 0 ? limit : DEFAULT_FREE_INVESTOR_CONNECTION_LIMIT;
      await this.platformRepository.saveSettings(initial);
    }
    if ((await this.platformRepository.countPlans()) === 0) {
      const currency = (await this.getSettings()).subscription.currency;
      await this.platformRepository.insertPlans(DEFAULT_PLANS.map((plan) => ({ ...plan, currency, isActive: true })));
    }
    this.cache = null;
  }
}

export default SettingsService;
