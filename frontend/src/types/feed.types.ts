export type FeedScope = "all" | "network" | "saved";

export interface FeedAuthor {
  _id: string;
  name: string;
  username?: string;
  profileImage?: string;
  profession?: string;
  role?: "entrepreneur" | "investor" | "admin";
}

export type ConnectionState = "none" | "pending" | "accepted" | "rejected" | "self";

export interface FeedConnectionStatus {
  status: ConnectionState;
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
  createdAt: string;
  updatedAt: string;
  author: FeedAuthor;
  isLiked: boolean;
  isSaved: boolean;
  connectionStatus: FeedConnectionStatus;
}

export interface FeedPage {
  posts: FeedPost[];
  nextCursor: string | null;
}

export interface PostComment {
  _id: string;
  postId: string;
  commentText: string;
  createdAt: string;
  userId: { _id: string; name: string; profileImage?: string } | string;
}

export interface CreatePostPayload {
  content: string;
  mediaUrl?: string;
  mediaType?: "image" | "video";
  hashtags: string[];
}

export interface StoryItem {
  _id: string;
  media: string;
  mediaType: "image" | "video";
  caption?: string;
  duration: number;
  createdAt: string;
  expiresAt: string;
  viewed: boolean;
  viewerCount: number;
}

export interface StoryGroup {
  user: { _id: string; name: string; profileImage?: string };
  isOwn: boolean;
  hasUnseen: boolean;
  stories: StoryItem[];
}

export interface StoryViewer {
  _id: string;
  name: string;
  profileImage?: string;
}
