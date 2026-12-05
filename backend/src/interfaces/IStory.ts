import mongoose from "mongoose";

export type StoryMediaType = "image" | "video";

export interface IStory extends mongoose.Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  media: string;
  mediaType?: StoryMediaType;
  caption?: string;
  viewers: mongoose.Types.ObjectId[];
  /** Seconds the story is shown for (video length, or the image default). */
  duration: number;
  createdAt: Date;
  expiresAt: Date;
}

export interface CreateStoryInput {
  media: string;
  mediaType: StoryMediaType;
  caption?: string;
  duration: number;
}

export interface StoryAuthor {
  _id: string;
  name: string;
  profileImage?: string;
}

export interface StoryItem {
  _id: string;
  media: string;
  mediaType: StoryMediaType;
  caption?: string;
  duration: number;
  createdAt: Date;
  expiresAt: Date;
  viewed: boolean;
  viewerCount: number;
}

export interface StoryGroup {
  user: StoryAuthor;
  isOwn: boolean;
  hasUnseen: boolean;
  stories: StoryItem[];
}
