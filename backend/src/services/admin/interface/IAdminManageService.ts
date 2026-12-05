import { AdminStats } from "../../../repositories/admin/interface/IAdminManageRepository";

export interface AdminListQuery {
  page: number;
  limit: number;
  skip: number;
  search?: string;
  status?: string;
  role?: string;
}

export interface IAdminManageService {
  getStats(): Promise<AdminStats>;
  setUserBlocked(userId: string, blocked: boolean): Promise<void>;
  approveEvent(eventId: string): Promise<void>;
  rejectEvent(eventId: string, reason: unknown): Promise<void>;
  setPostStatus(postId: string, status: unknown): Promise<void>;
  deletePost(postId: string): Promise<void>;
  deleteStory(storyId: string): Promise<void>;
}
