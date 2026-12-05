import { FilterQuery } from "mongoose";
import { IUser } from "../../../interfaces/IUser";
import { IPost } from "../../../interfaces/IPost";
import { EventDocument } from "../../../interfaces/IEvent";
import { PageQuery } from "../../../utils/pagination";

export interface AdminStats {
  users: { total: number; entrepreneurs: number; investors: number; blocked: number; premium: number; newThisMonth: number };
  content: { posts: number; hiddenPosts: number; activeStories: number };
  events: Record<string, number> & { total: number };
  revenue: {
    currency: string;
    subscriptions: number;
    tickets: number;
    total: number;
    monthly: Array<{ month: string; subscriptions: number; tickets: number }>;
  };
  topHosts: Array<{ _id: string; name: string; profileImage?: string; events: number }>;
  recentUsers: Array<Pick<IUser, "_id" | "name" | "email" | "role" | "profileImage" | "createdAt">>;
}

export interface IAdminManageRepository {
  listUsers(filter: FilterQuery<IUser>, page: PageQuery): Promise<{ items: IUser[]; total: number }>;
  setUserActive(userId: string, isActive: boolean): Promise<IUser | null>;
  listEvents(filter: FilterQuery<EventDocument>, page: PageQuery): Promise<{ items: EventDocument[]; total: number }>;
  findEventById(eventId: string): Promise<EventDocument | null>;
  updateEventReview(eventId: string, update: Partial<EventDocument>): Promise<EventDocument | null>;
  listPosts(filter: FilterQuery<IPost>, page: PageQuery): Promise<{ items: IPost[]; total: number }>;
  setPostStatus(postId: string, status: "active" | "hidden"): Promise<IPost | null>;
  listStories(page: PageQuery): Promise<{ items: unknown[]; total: number }>;
  deleteStory(storyId: string): Promise<boolean>;
  listSubscriptionPayments(page: PageQuery): Promise<{ items: unknown[]; total: number }>;
  getStats(now?: Date): Promise<AdminStats>;
}
