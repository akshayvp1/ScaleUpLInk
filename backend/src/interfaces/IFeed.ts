import { Types } from "mongoose";

export type FeedScope = "all" | "network" | "saved" | "user";

export interface FeedAuthor {
  _id: string;
  name: string;
  username?: string;
  profileImage?: string;
  profession?: string;
  role?: string;
}

export interface FeedConnectionStatus {
  status: "none" | "pending" | "accepted" | "rejected" | "self";
  connectionId?: string;
  isRequester?: boolean;
}

export interface FeedPost {
  _id: string;
  content: string;
  media: string[];
  mediaType: "image" | "video" | "none";
  postTag: string[];
  totalLikes: number;
  totalComments: number;
  totalShare: number;
  createdAt: Date;
  updatedAt: Date;
  author: FeedAuthor;
  /** Same as `author`; kept so older clients reading `userid` keep working. */
  userid: FeedAuthor;
  isLiked: boolean;
  isSaved: boolean;
  connectionStatus: FeedConnectionStatus;
}

export interface FeedPage {
  posts: FeedPost[];
  nextCursor: string | null;
}

/** Raw post row returned by the feed aggregation, before per-viewer enrichment. */
export interface FeedPostRow {
  _id: Types.ObjectId;
  content?: string;
  media?: string[];
  mediaType?: "image" | "video" | "none";
  postTag?: string[];
  totalLikes?: number;
  totalComments?: number;
  totalShare?: number;
  createdAt: Date;
  updatedAt: Date;
  author: {
    _id: Types.ObjectId;
    name: string;
    profileImage?: string;
    profession?: string;
    role?: string;
  };
}

export interface CreatePostInput {
  content: string;
  mediaUrl?: string;
  mediaType?: "image" | "video";
  hashtags: string[];
}
