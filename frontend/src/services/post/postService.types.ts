import type { Post, Share } from "../../types/post/post.types";

export interface PostUser {
  _id: string;
  name: string;
  email: string;
  profileImage?: string;
  profession?: string;
  bio?: string;
  role?: string;
  savedPost?: string[];
}

export interface PostFormData {
  mediaUrl: string;
  mediaType: "image" | "video";
  caption: string;
  hashtags: string[];
}

export interface SavePostResult {
  saved: boolean;
  savedPost: string[];
}

export interface LikeResult {
  liked: boolean;
  totalLikes: number;
}

export interface ShareDetails {
  post: Post;
  share: Share | null;
  totalShareCount: number;
}

export type ConnectionStatus = "none" | "pending" | "accepted" | "rejected";

export interface ConnectionStatusResult {
  status: ConnectionStatus;
  connectionId?: string;
  isRequester?: boolean;
}

export interface ConnectionUser {
  _id: string;
  name: string;
  profileImage?: string;
  profession?: string;
}

export interface ConnectionRecord {
  _id: string;
  requester: ConnectionUser;
  recipient: ConnectionUser;
  status: ConnectionStatus;
  createdAt: string;
  updatedAt: string;
}

/** A connection id, or anything carrying one (callers sometimes pass the whole record). */
export type ConnectionRef = string | ConnectionRecord | { _id?: string };

/** Always resolve to the MongoDB connection id, never the whole object. */
export const getConnectionId = (connection: ConnectionRef): string => {
  if (typeof connection === "string") return connection;
  if (connection && typeof connection === "object" && typeof connection._id === "string") {
    return connection._id;
  }
  throw new Error("Invalid connection ID");
};
