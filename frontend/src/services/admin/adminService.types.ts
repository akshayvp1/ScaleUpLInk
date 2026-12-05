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

export interface AdminSettingsResponse {
  data: PlatformSettings;
  meta: { ai: { configured: boolean; model: string | null; provider?: string | null; requestsToday: number } };
}

export type PlanPayload = Pick<
  SubscriptionPlan,
  'code' | 'name' | 'description' | 'price' | 'durationDays' | 'features' | 'isActive' | 'isFeatured' | 'sortOrder'
>;
