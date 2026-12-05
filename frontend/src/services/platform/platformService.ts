import { api } from "../../utils/axiosInterceptor";

export interface PlatformSettings {
  general: { siteName: string; supportEmail: string; allowSignups: boolean; announcement: string };
  subscription: { enabled: boolean; currency: string; freeInvestorConnectionLimit: number };
  features: { stories: boolean; events: boolean; news: boolean };
  uploads: { maxImageMb: number; maxVideoMb: number; maxFileMb: number };
  ai: {
    enabled: boolean;
    assistant: boolean;
    postWriter: boolean;
    smartReplies: boolean;
    eventWriter: boolean;
    profileWriter: boolean;
    dailyLimitPerUser: number;
  };
}

/** What every visitor can see; `ai.available` is false when no AI key is configured. */
export type PublicSettings = Omit<PlatformSettings, "ai"> & {
  ai: Omit<PlatformSettings["ai"], "dailyLimitPerUser"> & { available: boolean };
};

export interface SubscriptionPlan {
  id: string;
  code: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  durationDays: number;
  features: string[];
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
}

export const DEFAULT_PUBLIC_SETTINGS: PublicSettings = {
  general: { siteName: "ScaleUp Link", supportEmail: "", allowSignups: true, announcement: "" },
  subscription: { enabled: true, currency: "inr", freeInvestorConnectionLimit: 1 },
  features: { stories: true, events: true, news: true },
  uploads: { maxImageMb: 10, maxVideoMb: 100, maxFileMb: 25 },
  ai: {
    enabled: false,
    available: false,
    assistant: false,
    postWriter: false,
    smartReplies: false,
    eventWriter: false,
    profileWriter: false,
  },
};

const platformService = {
  async getSettings(): Promise<PublicSettings> {
    const { data } = await api.shared.get<{ data: PublicSettings }>("/settings");
    return data.data;
  },

  async getPlans(): Promise<SubscriptionPlan[]> {
    const { data } = await api.shared.get<{ data: SubscriptionPlan[] }>("/plans");
    return data.data;
  },
};

export default platformService;
