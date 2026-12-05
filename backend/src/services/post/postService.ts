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
import {
  CreatePostInput,
  FeedConnectionStatus,
  FeedPage,
  FeedPost,
  FeedPostRow,
} from "../../interfaces/IFeed";
import { BadRequestError, ForbiddenError, NotFoundError } from "../../utils/error";

const MAX_CONTENT_LENGTH = 5000;
const MAX_COMMENT_LENGTH = 1000;
const MAX_HASHTAGS = 10;

const assertObjectId = (value: string | undefined, label: string): string => {
  if (!value || !Types.ObjectId.isValid(value)) throw new BadRequestError(`Invalid ${label}`);
  return value;
};

const normalizeHashtags = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];
  const tags = value
    .filter((tag): tag is string => typeof tag === "string")
    .map((tag) => tag.replace(/^#+/, "").trim().toLowerCase())
    .filter((tag) => /^[\p{L}\p{N}_-]{1,40}$/u.test(tag));
  return [...new Set(tags)].slice(0, MAX_HASHTAGS);
};

/** Validates a create-post request body. Accepts `caption` (legacy) or `content`. */
export const parseCreatePostInput = (body: unknown): CreatePostInput => {
  const raw = (body ?? {}) as Record<string, unknown>;
  const contentSource = raw.content ?? raw.caption ?? "";
  if (typeof contentSource !== "string") throw new BadRequestError("Post text must be a string");

  const content = contentSource.trim();
  if (content.length > MAX_CONTENT_LENGTH) {
    throw new BadRequestError(`Post text cannot exceed ${MAX_CONTENT_LENGTH} characters`);
  }

  let mediaUrl: string | undefined;
  if (raw.mediaUrl !== undefined && raw.mediaUrl !== null && raw.mediaUrl !== "") {
    if (typeof raw.mediaUrl !== "string" || !/^https:\/\/\S+$/i.test(raw.mediaUrl)) {
      throw new BadRequestError("Media must be a valid https URL");
    }
    mediaUrl = raw.mediaUrl;
  }

  const mediaType = raw.mediaType === "video" ? "video" : "image";

  if (!content && !mediaUrl) throw new BadRequestError("Add some text or media to your post");

  return { content, mediaUrl, mediaType, hashtags: normalizeHashtags(raw.hashtags) };
};

const encodeCursor = (row: FeedPostRow): string =>
  `${new Date(row.createdAt).toISOString()}_${row._id.toString()}`;

const decodeCursor = (cursor?: string): { createdAt: Date; id: Types.ObjectId } | undefined => {
  if (!cursor) return undefined;
  const [iso, id] = cursor.split("_");
  const createdAt = new Date(iso ?? "");
  if (!id || !Types.ObjectId.isValid(id) || Number.isNaN(createdAt.getTime())) {
    throw new BadRequestError("Invalid cursor");
  }
  return { createdAt, id: new Types.ObjectId(id) };
};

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
    if (typeof commentText !== "string" || !commentText.trim()) {
      throw new BadRequestError("Comment cannot be empty");
    }
    if (commentText.length > MAX_COMMENT_LENGTH) {
      throw new BadRequestError(`Comment cannot exceed ${MAX_COMMENT_LENGTH} characters`);
    }
    return this.commentRepository.addComment(postId, userId, commentText.trim());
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

  // ---------------------------------------------------------------------------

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

    const savedSet = new Set(savedIds.map((id) => id.toString()));
    const connectionByUser = new Map<string, FeedConnectionStatus>();
    for (const connection of connections) {
      const requester = connection.requester.toString();
      const other = requester === viewerId ? connection.recipient.toString() : requester;
      connectionByUser.set(other, {
        status: connection.status,
        connectionId: connection._id.toString(),
        isRequester: requester === viewerId,
      });
    }

    return rows.map((row) => {
      const authorId = row.author._id.toString();
      const author = {
        _id: authorId,
        name: row.author.name,
        profileImage: row.author.profileImage,
        profession: row.author.profession,
        role: row.author.role,
      };
      const id = row._id.toString();

      return {
        _id: id,
        content: row.content ?? "",
        media: row.media ?? [],
        mediaType: row.mediaType ?? (row.media?.length ? "image" : "none"),
        postTag: row.postTag ?? [],
        totalLikes: row.totalLikes ?? 0,
        totalComments: row.totalComments ?? 0,
        totalShare: row.totalShare ?? 0,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        author,
        userid: author,
        isLiked: likedIds.has(id),
        isSaved: savedSet.has(id),
        connectionStatus:
          authorId === viewerId ? { status: "self" } : connectionByUser.get(authorId) ?? { status: "none" },
      };
    });
  }
}

export default PostService;
