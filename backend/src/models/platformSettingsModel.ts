import { Schema, model, Document } from "mongoose";

export interface PlatformSettings {
  general: {
    siteName: string;
    supportEmail: string;
    allowSignups: boolean;
    /** Shown as a banner to every signed-in user when set. */
    announcement: string;
  };
  subscription: {
    enabled: boolean;
    currency: string;
    freeInvestorConnectionLimit: number;
  };
  features: {
    stories: boolean;
    events: boolean;
    news: boolean;
  };
  uploads: {
    maxImageMb: number;
    maxVideoMb: number;
    maxFileMb: number;
  };
  ai: {
    enabled: boolean;
    assistant: boolean;
    postWriter: boolean;
    smartReplies: boolean;
    eventWriter: boolean;
    profileWriter: boolean;
    /** AI requests each user may make per day (0 = unlimited). */
    dailyLimitPerUser: number;
  };
}

export interface IPlatformSettings extends PlatformSettings, Document {
  key: string;
  updatedAt: Date;
}

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  general: { siteName: "ScaleUp Link", supportEmail: "", allowSignups: true, announcement: "" },
  subscription: { enabled: true, currency: "inr", freeInvestorConnectionLimit: 1 },
  features: { stories: true, events: true, news: true },
  uploads: { maxImageMb: 10, maxVideoMb: 100, maxFileMb: 25 },
  ai: {
    enabled: true,
    assistant: true,
    postWriter: true,
    smartReplies: true,
    eventWriter: true,
    profileWriter: true,
    dailyLimitPerUser: 50,
  },
};

const platformSettingsSchema = new Schema<IPlatformSettings>(
  {
    key: { type: String, required: true, unique: true, default: "global" },
    general: {
      siteName: { type: String, trim: true, maxlength: 60 },
      supportEmail: { type: String, trim: true, maxlength: 120 },
      allowSignups: Boolean,
      announcement: { type: String, trim: true, maxlength: 280 },
    },
    subscription: {
      enabled: Boolean,
      currency: { type: String, lowercase: true, trim: true },
      freeInvestorConnectionLimit: { type: Number, min: 0, max: 1000 },
    },
    features: { stories: Boolean, events: Boolean, news: Boolean },
    uploads: {
      maxImageMb: { type: Number, min: 1, max: 50 },
      maxVideoMb: { type: Number, min: 1, max: 500 },
      maxFileMb: { type: Number, min: 1, max: 100 },
    },
    ai: {
      enabled: Boolean,
      assistant: Boolean,
      postWriter: Boolean,
      smartReplies: Boolean,
      eventWriter: Boolean,
      profileWriter: Boolean,
      dailyLimitPerUser: { type: Number, min: 0, max: 10_000 },
    },
  },
  { timestamps: true, minimize: false }
);

export const PlatformSettingsModel = model<IPlatformSettings>("PlatformSettings", platformSettingsSchema);
