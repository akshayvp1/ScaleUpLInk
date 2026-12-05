import { Request, Response } from "express";
import { inject, injectable } from "tsyringe";
import { Server } from "socket.io";

import { IPostController } from "./interface/IPostController";
import PostService from "../../services/post/postService";
import NotificationService from "../../services/notification/notificationService";
import ChatService from "../../services/chat/chatService";
import { FeedScope } from "../../interfaces/IFeed";
import { AuthError, AuthErrorCode, BadRequestError } from "../../utils/error";
import { queryString } from "../../utils/pagination";

const FEED_SCOPES: FeedScope[] = ["all", "network", "saved"];
const DEFAULT_FEED_LIMIT = 10;
const MAX_FEED_LIMIT = 30;

const requireUserId = (req: Request): string => {
  const id = req.user?.id;
  if (!id) throw new AuthError(AuthErrorCode.UNAUTHENTICATED);
  return id;
};

const feedLimit = (req: Request): number => {
  const parsed = Number.parseInt(String(req.query.limit ?? ""), 10);
  return Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, MAX_FEED_LIMIT) : DEFAULT_FEED_LIMIT;
};

const logFailure = (label: string) => (error: unknown) => console.error(`[post] ${label} failed:`, error);

/**
 * All handlers throw on failure; routes wrap them with `asyncHandler` so the
 * central error middleware turns AppErrors into the right HTTP status.
 */
@injectable()
class PostController implements IPostController {
  constructor(
    @inject("PostService") private readonly postService: PostService,
    @inject("NotificationService") private readonly notificationService: NotificationService,
    @inject("ChatService") private readonly chatService: ChatService
  ) {}

  addPost = async (req: Request, res: Response): Promise<void> => {
    const post = await this.postService.createPost(requireUserId(req), req.body);
    res.status(201).json({ message: "Post published", post });
  };

  /** GET /feed?scope=all|network|saved&cursor=&limit= */
  getFeed = async (req: Request, res: Response): Promise<void> => {
    const requested = queryString(req.query.scope) as FeedScope | undefined;
    const scope = requested && FEED_SCOPES.includes(requested) ? requested : "all";
    const page = await this.postService.getFeed({
      viewerId: requireUserId(req),
      scope,
      cursor: queryString(req.query.cursor),
      limit: feedLimit(req),
    });
    res.status(200).json(page);
  };

  /** Legacy endpoints (/posts, /get-posts): first page of the main feed. */
  getUserPosts = async (req: Request, res: Response): Promise<void> => {
    const page = await this.postService.getFeed({ viewerId: requireUserId(req), scope: "all", limit: MAX_FEED_LIMIT });
    res.status(200).json({ message: "Posts retrieved successfully", posts: page.posts });
  };

  getPost = this.getUserPosts;

  getPostById = async (req: Request, res: Response): Promise<void> => {
    const post = await this.postService.getPostForViewer(String(req.params.postId), requireUserId(req));
    res.status(200).json({ post });
  };

  getPostsByUserId = async (req: Request, res: Response): Promise<void> => {
    const page = await this.postService.getFeed({
      viewerId: requireUserId(req),
      scope: "user",
      targetUserId: String(req.params.userId),
      cursor: queryString(req.query.cursor),
      limit: req.query.limit ? feedLimit(req) : 50,
    });
    res.status(200).json({ message: "Posts retrieved successfully", ...page });
  };

  addLike = async (req: Request, res: Response): Promise<void> => {
    const userId = requireUserId(req);
    const postId = String(req.params.postId);
    const result = await this.postService.addLike(postId, userId);

    if (result.isNewLike) {
      const ownerId = await this.postService.getPostOwnerId(postId);
      if (ownerId) this.notificationService.notifyLike(userId, ownerId, postId).catch(logFailure("notifyLike"));
    }

    res.status(200).json({ message: "Post liked", post: result });
  };

  unLike = async (req: Request, res: Response): Promise<void> => {
    const result = await this.postService.unLike(String(req.params.postId), requireUserId(req));
    res.status(200).json({ message: "Post unliked", post: result });
  };

  addComment = async (req: Request, res: Response): Promise<void> => {
    const userId = requireUserId(req);
    const postId = String(req.params.postId);
    const comment = await this.postService.addComment(postId, userId, req.body?.commentText);

    const ownerId = await this.postService.getPostOwnerId(postId);
    if (ownerId) this.notificationService.notifyComment(userId, ownerId, postId).catch(logFailure("notifyComment"));

    res.status(201).json({ message: "Comment added", post: comment, comment });
  };

  getComments = async (req: Request, res: Response): Promise<void> => {
    const comments = await this.postService.getComments(String(req.params.postId));
    res.status(200).json({ comments });
  };

  savePost = async (req: Request, res: Response): Promise<void> => {
    const result = await this.postService.savePost(requireUserId(req), String(req.params.postId));
    res.status(200).json({ message: result.saved ? "Post saved" : "Post removed from saved", ...result });
  };

  sharePost = async (req: Request, res: Response): Promise<void> => {
    const post = await this.postService.sharePost(requireUserId(req), String(req.params.postId));
    res.status(200).json({ message: "Post shared", post });
  };

  /**
   * Shares a post with selected people: records the share, sends a
   * notification, and drops the post into the chat thread for connected users.
   */
  shareToUsers = async (req: Request, res: Response): Promise<void> => {
    const senderId = requireUserId(req);
    const postId = String(req.params.postId);
    const { userIds } = (req.body ?? {}) as { userIds?: unknown };

    if (!Array.isArray(userIds) || userIds.length === 0) {
      throw new BadRequestError("Select at least one person to share with");
    }
    const recipients = [...new Set(userIds.filter((id): id is string => typeof id === "string"))]
      .filter((id) => id !== senderId)
      .slice(0, 50);

    const post = await this.postService.sharePost(senderId, postId);
    await this.notificationService.notifyPostShare(senderId, recipients, postId);

    const io = req.app.get("io") as Server | undefined;
    await Promise.all(
      recipients.map(async (receiverId) => {
        try {
          const saved = await this.chatService.saveMessage(senderId, receiverId, { text: "", type: "post", postId });
          if (!io) return;
          const payload = {
            _id: saved._id.toString(),
            senderId,
            receiverId,
            text: saved.text,
            type: saved.type ?? "post",
            postId: saved.postId,
            postContent: saved.postContent,
            postMedia: saved.postMedia,
            postAuthorName: saved.postAuthorName,
            seen: false,
            createdAt: saved.createdAt,
          };
          io.to(receiverId).emit("receive_message", payload);
          io.to(senderId).emit("message_sent", payload);
        } catch (error) {
          if (!(error instanceof Error) || error.message !== "NOT_CONNECTED") {
            console.error("[post] Failed to share post in chat:", error);
          }
        }
      })
    );

    res.status(200).json({ message: "Post shared", post });
  };

  deletePost = async (req: Request, res: Response): Promise<void> => {
    await this.postService.deletePost(requireUserId(req), String(req.params.postId));
    res.status(200).json({ message: "Post deleted" });
  };

  getShareDetails = async (req: Request, res: Response): Promise<void> => {
    const result = await this.postService.getShareDetails(
      String(req.params.postId),
      queryString(req.query.sharedBy)
    );
    if (!result) {
      res.status(404).json({ message: "Post not found" });
      return;
    }
    res.status(200).json(result);
  };
}

export default PostController;
