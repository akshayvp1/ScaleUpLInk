import { Types } from "mongoose";
import { IPost } from "../../../interfaces/IPost";
import { CreatePostInput, FeedPostRow } from "../../../interfaces/IFeed";
import type { FeedQueryOptions } from "../postRepository";

export interface PostSharePreview {
  postContent: string;
  postMedia?: string;
  postAuthorName?: string;
}

export interface IPostRepository {
  create(userId: string, input: CreatePostInput): Promise<IPost>;
  findFeed(options: FeedQueryOptions): Promise<FeedPostRow[]>;
  findFeedRowById(postId: string): Promise<FeedPostRow | null>;
  getSavedPostIds(userId: string): Promise<Types.ObjectId[]>;
  toggleSavePost(userId: string, postId: string): Promise<{ saved: boolean; savedPost: string[] }>;
  deleteWithRelations(postId: string): Promise<boolean>;
  findOwnerId(postId: string): Promise<string | null>;
  getSharePreview(postId: string): Promise<PostSharePreview | null>;
}
