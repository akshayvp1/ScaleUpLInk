import type { IUser } from "../../types/auth/auth.types";
import type { Comment, Post } from "../../types/post/post.types";
import type { ConnectionRecord } from "../../services/post/postService";

/**
 * Minimal shape for a row in the connections list: works for full IUser
 * results and the lighter requester/recipient objects on a ConnectionRecord.
 */
export interface ProfileListUser {
  _id: string;
  name?: string;
  profileImage?: string;
  profession?: string;
  role?: string;
}

/** Backend documents carry `_id`; some older payloads only have `id`. */
export const getUserId = (user: Partial<IUser> | null | undefined): string | undefined =>
  user?._id ?? user?.id;

/** Post.userid is either populated (object) or a raw id string depending on the endpoint. */
export const getPostOwnerId = (post: Pick<Post, "userid"> | null | undefined): string | undefined => {
  if (!post) return undefined;
  return typeof post.userid === "object" ? post.userid._id : post.userid;
};

/** The post author when populated, otherwise undefined. */
export const getPostAuthor = (post: Pick<Post, "userid"> | null | undefined) =>
  post && typeof post.userid === "object" ? post.userid : undefined;

/** The comment author when populated, otherwise undefined. */
export const getCommentUser = (comment: Comment) =>
  typeof comment.userId === "object" ? comment.userId : undefined;

/** The side of a connection that is NOT the profile owner. */
export const getOtherPartyInConnection = (
  connection: ConnectionRecord,
  profileId: string
): ProfileListUser =>
  connection.requester._id === profileId ? connection.recipient : connection.requester;
