import { api } from '../../utils/axiosInterceptor';
import type {
  AdminEvent,
  AdminListParams,
  AdminPost,
  AdminStats,
  AdminStory,
  AdminSubscriptionPayment,
  AdminUser,
  Paginated,
} from './adminService.types';

export type * from './adminService.types';
export type { PlatformSettings, SubscriptionPlan } from '../platform/platformService';
export { platformAdminService } from './platformAdminService';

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
