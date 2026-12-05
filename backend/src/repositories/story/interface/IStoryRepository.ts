import { Types } from "mongoose";
import { CreateStoryInput, IStory } from "../../../interfaces/IStory";

export interface PopulatedStory extends Omit<IStory, "userId"> {
  userId: { _id: Types.ObjectId; name: string; profileImage?: string; isActive?: boolean };
}

export interface IStoryRepository {
  create(userId: string, input: CreateStoryInput): Promise<IStory>;
  findActiveByUsers(userIds: string[]): Promise<PopulatedStory[]>;
  findById(storyId: string): Promise<IStory | null>;
  addViewer(storyId: string, userId: string): Promise<IStory | null>;
  getViewers(storyId: string): Promise<Array<{ _id: Types.ObjectId; name: string; profileImage?: string }>>;
  deleteById(storyId: string): Promise<boolean>;
}
