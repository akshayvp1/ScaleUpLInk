import { api } from '../../utils/axiosInterceptor';
import type { PlatformSettings, SubscriptionPlan } from '../platform/platformService';

/** Shapes returned by the admin API (`/admin/...`). */

export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AdminListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  role?: string;
}

export interface AdminUserRef {
  _id: string;
  name: string;
  email?: string;
  profileImage?: string;
  role?: string;
}

export interface AdminUser extends AdminUserRef {
  role: 'entrepreneur' | 'investor' | 'admin';
  isActive?: boolean;
  isVerified?: boolean;
  profession?: string;
  createdAt?: string;
  subscription?: { plan?: 'free' | 'monthly' | 'yearly'; currentPeriodEnd?: string };
}

export type AdminEventStatus = 'pending' | 'approve' | 'rejected' | 'cancelled' | 'completed';

export interface AdminEvent {
  _id: string;
  user_id: AdminUserRef | null;
  eventTitle: string;
  eventDescription: string;
  eventType: string;
  eventStatus: AdminEventStatus;
  eventVisibility: 'Public' | 'Private';
  startDate: string;
  startTime: string;
  endingDate: string;
  endingTime?: string;
  venueName: string;
  venueAddress?: string;
  city: string;
  tickets: Array<{ type: string; price: number; quantity: number }>;
  ageRestriction: boolean;
  mainBanner: string;
  attendees: number;
  rejectionReason?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface AdminPost {
  _id: string;
  userid: AdminUserRef | null;
  content: string;
  media: string[];
  mediaType?: 'image' | 'video' | 'none';
  status: 'active' | 'hidden';
  totalLikes: number;
  totalComments: number;
  totalShare: number;
  createdAt: string;
}

export interface AdminStory {
  _id: string;
  userId: AdminUserRef | null;
  media: string;
  mediaType: 'image' | 'video';
  caption?: string;
  viewerCount?: number;
  createdAt: string;
  expiresAt: string;
}

export interface AdminSubscriptionPayment {
  _id: string;
  userId: AdminUserRef | null;
  plan: 'monthly' | 'yearly';
  amount: number;
  currency: string;
  status: 'pending' | 'paid' | 'failed';
  paymentIntentId: string;
  periodStart?: string;
  periodEnd?: string;
  createdAt: string;
}

export interface AdminStats {
  users: { total: number; entrepreneurs: number; investors: number; blocked: number; premium: number; newThisMonth: number };
  content: { posts: number; hiddenPosts: number; activeStories: number };
  events: Record<AdminEventStatus, number> & { total: number };
  revenue: {
    currency: string;
    subscriptions: number;
    tickets: number;
    total: number;
    monthly: Array<{ month: string; subscriptions: number; tickets: number }>;
  };
  topHosts: Array<{ _id: string; name: string; profileImage?: string; events: number }>;
  recentUsers: Array<AdminUserRef & { createdAt?: string }>;
}

const cleanParams = (params: AdminListParams = {}) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== '' && value !== 'all'));

const list = async <T>(path: string, params?: AdminListParams): Promise<Paginated<T>> => {
  const { data } = await api.admin.get<{ data: Paginated<T> }>(path, { params: cleanParams(params) });
  return data.data;
};

const adminService = {
  async getStats(): Promise<AdminStats> {
    const { data } = await api.admin.get<{ data: AdminStats }>('/stats');
    return data.data;
  },

  // Users
  listUsers: (params?: AdminListParams) => list<AdminUser>('/users', params),
  async setUserBlocked(userId: string, blocked: boolean): Promise<void> {
    await api.admin.patch(`/users/${userId}/${blocked ? 'block' : 'unblock'}`);
  },

  // Events
  listEvents: (params?: AdminListParams) => list<AdminEvent>('/events', params),
  async approveEvent(eventId: string): Promise<void> {
    await api.admin.patch(`/events/${eventId}/approve`);
  },
  async rejectEvent(eventId: string, reason: string): Promise<void> {
    await api.admin.patch(`/events/${eventId}/reject`, { reason });
  },

  // Posts
  listPosts: (params?: AdminListParams) => list<AdminPost>('/posts', params),
  async setPostStatus(postId: string, status: 'active' | 'hidden'): Promise<void> {
    await api.admin.patch(`/posts/${postId}/status`, { status });
  },
  async deletePost(postId: string): Promise<void> {
    await api.admin.delete(`/posts/${postId}`);
  },

  // Stories
  listStories: (params?: AdminListParams) => list<AdminStory>('/stories', params),
  async deleteStory(storyId: string): Promise<void> {
    await api.admin.delete(`/stories/${storyId}`);
  },

  // Subscriptions
  listSubscriptionPayments: (params?: AdminListParams) => list<AdminSubscriptionPayment>('/subscriptions', params),
};

export default adminService;

// ---------------------------------------------------------------- platform

export type { PlatformSettings, SubscriptionPlan } from '../platform/platformService';

export interface AdminSettingsResponse {
  data: PlatformSettings;
  meta: { ai: { configured: boolean; model: string | null; provider?: string | null; requestsToday: number } };
}

export type PlanPayload = Pick<
  SubscriptionPlan,
  'code' | 'name' | 'description' | 'price' | 'durationDays' | 'features' | 'isActive' | 'isFeatured' | 'sortOrder'
>;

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
