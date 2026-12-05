import { IStory, StoryGroup } from "../../../interfaces/IStory";

export interface IStoryService {
  createStory(userId: string, body: unknown): Promise<IStory>;
  getStoryFeed(viewerId: string): Promise<StoryGroup[]>;
  getUserStoryGroup(viewerId: string, userId: string): Promise<StoryGroup | null>;
  markViewed(storyId: string, viewerId: string): Promise<void>;
  getViewers(storyId: string, requesterId: string): Promise<Array<{ _id: string; name: string; profileImage?: string }>>;
  deleteStory(storyId: string, requesterId: string): Promise<void>;
}
