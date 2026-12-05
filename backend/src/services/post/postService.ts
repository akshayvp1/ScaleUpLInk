import { inject, injectable } from "tsyringe";
import { FilterQuery, Types } from "mongoose";

import IPostService, { FeedRequest } from "./interface/IPostService";
import { IPostRepository } from "../../repositories/post/interface/IPostRepository";
import { IConnectionRepository } from "../../repositories/connection/interface/IConnectionRepository";
import LikeRepository from "../../repositories/like/likeRepository";
import CommentRepository from "../../repositories/comment/commentRepository";
import ShareRepository from "../../repositories/share/shareRepository";
import { IPost } from "../../interfaces/IPost";
import { IComment } from "../../interfaces/IComment";
import { FeedPage, FeedPost, FeedPostRow } from "../../interfaces/IFeed";
import { ForbiddenError, NotFoundError } from "../../utils/error";
import {
  assertObjectId,
  decodeCursor,
  encodeCursor,
  parseCommentText,
  parseCreatePostInput,
} from "./postInput";
import { mapConnectionsByUser, toFeedPost } from "./feedMapper";

export { parseCreatePostInput };

@injectable()
class PostService implements IPostService {
  constructor(
    @inject("PostRepository") private readonly postRepository: IPostRepository,
    @inject("IConnectionRepository") private readonly connectionRepository: IConnectionRepository,
    @inject("LikeRepository") private readonly likeRepository: LikeRepository,
    @inject("CommentRepository") private readonly commentRepository: CommentRepository,
    @inject("ShareRepository") private readonly shareRepository: ShareRepository
  ) {}

  async createPost(userId: string, body: unknown): Promise<FeedPost> {
    const input = parseCreatePostInput(body);
    const post = await this.postRepository.create(userId, input);
    return this.getPostForViewer(post._id.toString(), userId);
  }

  async getFeed({ viewerId, scope, targetUserId, cursor, limit }: FeedRequest): Promise<FeedPage> {
    const filter = await this.buildScopeFilter(viewerId, scope, targetUserId);
    if (!filter) return { posts: [], nextCursor: null };

    // Fetch one extra row so we know whether another page exists.
    const rows = await this.postRepository.findFeed({ filter, limit: limit + 1, before: decodeCursor(cursor) });
    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    const lastRow = pageRows[pageRows.length - 1];

    return {
      posts: await this.enrich(pageRows, viewerId),
      nextCursor: hasMore && lastRow ? encodeCursor(lastRow) : null,
    };
  }

  async getPostForViewer(postId: string, viewerId: string): Promise<FeedPost> {
    const row = await this.postRepository.findFeedRowById(assertObjectId(postId, "post id"));
    if (!row) throw new NotFoundError("Post not found");
    const [post] = await this.enrich([row], viewerId);
    return post as FeedPost;
  }

  async getPostOwnerId(postId: string): Promise<string | null> {
    return this.postRepository.findOwnerId(postId);
  }

  async addLike(postId: string, userId: string) {
    await this.getPostOwnerOrThrow(postId);
    return this.likeRepository.addLike(postId, userId);
  }

  async unLike(postId: string, userId: string) {
    assertObjectId(postId, "post id");
    return this.likeRepository.removeLike(postId, userId);
  }

  async addComment(postId: string, userId: string, commentText: unknown): Promise<IComment> {
    await this.getPostOwnerOrThrow(postId);
    return this.commentRepository.addComment(postId, userId, parseCommentText(commentText));
  }

  async getComments(postId: string): Promise<IComment[]> {
    return this.commentRepository.getCommentsForPost(assertObjectId(postId, "post id"));
  }

  async savePost(userId: string, postId: string) {
    await this.getPostOwnerOrThrow(postId);
    return this.postRepository.toggleSavePost(userId, postId);
  }

  async sharePost(userId: string, postId: string) {
    await this.getPostOwnerOrThrow(postId);
    return this.shareRepository.addShare(postId, userId);
  }

  async deletePost(userId: string, postId: string): Promise<void> {
    const ownerId = await this.getPostOwnerOrThrow(postId);
    if (ownerId !== userId) throw new ForbiddenError("You can only delete your own posts");
    await this.postRepository.deleteWithRelations(postId);
  }

  async getShareDetails(postId: string, sharedBy?: string) {
    return this.shareRepository.getShareDetails(postId, sharedBy);
  }

  private async getPostOwnerOrThrow(postId: string): Promise<string> {
    const ownerId = await this.postRepository.findOwnerId(assertObjectId(postId, "post id"));
    if (!ownerId) throw new NotFoundError("Post not found");
    return ownerId;
  }

  /** Returns the Mongo filter for a feed scope, or null when the scope is empty. */
  private async buildScopeFilter(
    viewerId: string,
    scope: FeedRequest["scope"],
    targetUserId?: string
  ): Promise<FilterQuery<IPost> | null> {
    switch (scope) {
      case "network": {
        const ids = await this.connectionRepository.getConnectedUserIds(viewerId);
        return { userid: { $in: [viewerId, ...ids].map((id) => new Types.ObjectId(id)) } };
      }
      case "saved": {
        const saved = await this.postRepository.getSavedPostIds(viewerId);
        return saved.length ? { _id: { $in: saved } } : null;
      }
      case "user":
        return { userid: new Types.ObjectId(assertObjectId(targetUserId, "user id")) };
      case "all":
      default:
        return {};
    }
  }

  /** Adds viewer-specific fields (liked / saved / connection status) in three batched queries. */
  private async enrich(rows: FeedPostRow[], viewerId: string): Promise<FeedPost[]> {
    if (!rows.length) return [];

    const postIds = rows.map((row) => row._id.toString());
    const authorIds = [...new Set(rows.map((row) => row.author._id.toString()))].filter((id) => id !== viewerId);

    const [likedIds, savedIds, connections] = await Promise.all([
      this.likeRepository.getLikedPostIds(viewerId, postIds),
      this.postRepository.getSavedPostIds(viewerId),
      this.connectionRepository.findAllBetween(viewerId, authorIds),
    ]);

    const ctx = {
      viewerId,
      likedIds,
      savedIds: new Set(savedIds.map((id) => id.toString())),
      connectionByUser: mapConnectionsByUser(connections, viewerId),
    };
    return rows.map((row) => toFeedPost(row, ctx));
  }
}

export default PostService;
