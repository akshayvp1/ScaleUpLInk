import { api } from "../../utils/axiosInterceptor";
import type { SubscriptionPlan } from "../platform/platformService";

export type { SubscriptionPlan };

export interface SubscriptionStatus {
  /** "free" or the code of the purchased plan. */
  plan: string;
  planName: string | null;
  isActive: boolean;
  currentPeriodEnd: string | null;
  freeInvestorConnectionLimit: number;
}

export interface SubscriptionPayment {
  _id: string;
  plan: string;
  planName?: string;
  amount: number;
  currency: string;
  periodStart?: string;
  periodEnd?: string;
  createdAt: string;
}

export interface SubscriptionOverview {
  plans: SubscriptionPlan[];
  status: SubscriptionStatus;
  history: SubscriptionPayment[];
}

const subscriptionService = {
  async getOverview(): Promise<SubscriptionOverview> {
    const { data } = await api.stripe.get<SubscriptionOverview>("/subscription");
    return data;
  },

  async createIntent(planCode: string): Promise<{ clientSecret: string; plan: SubscriptionPlan }> {
    const { data } = await api.stripe.post("/subscription/intent", { plan: planCode });
    return data;
  },

  async confirm(paymentIntentId: string): Promise<SubscriptionStatus> {
    const { data } = await api.stripe.post<{ status: SubscriptionStatus }>("/subscription/confirm", { paymentIntentId });
    return data.status;
  },
};

export default subscriptionService;
