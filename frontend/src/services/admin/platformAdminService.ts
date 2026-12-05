import { api } from '../../utils/axiosInterceptor';
import type { PlatformSettings, SubscriptionPlan } from '../platform/platformService';
import type { AdminSettingsResponse, PlanPayload } from './adminService.types';

/** Admin endpoints for platform settings and subscription plans. */
export const platformAdminService = {
  async getSettings(): Promise<AdminSettingsResponse> {
    const { data } = await api.admin.get<AdminSettingsResponse>('/settings');
    return data;
  },
  async updateSettings(patch: Partial<{ [K in keyof PlatformSettings]: Partial<PlatformSettings[K]> }>): Promise<PlatformSettings> {
    const { data } = await api.admin.put<{ data: PlatformSettings }>('/settings', patch);
    return data.data;
  },
  async listPlans(): Promise<SubscriptionPlan[]> {
    const { data } = await api.admin.get<{ data: SubscriptionPlan[] }>('/plans');
    return data.data;
  },
  async createPlan(plan: PlanPayload): Promise<SubscriptionPlan> {
    const { data } = await api.admin.post<{ data: SubscriptionPlan }>('/plans', plan);
    return data.data;
  },
  async updatePlan(planId: string, plan: Partial<PlanPayload>): Promise<SubscriptionPlan> {
    const { data } = await api.admin.patch<{ data: SubscriptionPlan }>(`/plans/${planId}`, plan);
    return data.data;
  },
  async deletePlan(planId: string): Promise<{ archived: boolean; message: string }> {
    const { data } = await api.admin.delete<{ archived: boolean; message: string }>(`/plans/${planId}`);
    return data;
  },
};
