import { IComment } from "../../../interfaces/IComment";
import { FeedPage, FeedPost, FeedScope } from "../../../interfaces/IFeed";

export interface FeedRequest {
  viewerId: string;
  scope: FeedScope;
  /** Required when scope is "user". */
  targetUserId?: string;
  cursor?: string;
  limit: number;
}

export default interface IPostService {
  createPost(userId: string, body: unknown): Promise<FeedPost>;
  getFeed(request: FeedRequest): Promise<FeedPage>;
  getPostForViewer(postId: string, viewerId: string): Promise<FeedPost>;
  getPostOwnerId(postId: string): Promise<string | null>;
  addComment(postId: string, userId: string, commentText: unknown): Promise<IComment>;
  getComments(postId: string): Promise<IComment[]>;
  deletePost(userId: string, postId: string): Promise<void>;
}
