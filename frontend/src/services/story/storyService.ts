import { api } from "../../utils/axiosInterceptor";
import type { StoryGroup, StoryViewer } from "../../types/feed.types";

export interface CreateStoryPayload {
  media: string;
  mediaType: "image" | "video";
  caption?: string;
  duration?: number;
}

const storyService = {
  /** Your stories plus your connections' stories, grouped per person. */
  async getFeed(): Promise<StoryGroup[]> {
    const { data } = await api.shared.get<{ groups: StoryGroup[] }>("/stories/feed");
    return data.groups ?? [];
  },

  async create(payload: CreateStoryPayload): Promise<void> {
    await api.shared.post("/stories", payload);
  },

  async markViewed(storyId: string): Promise<void> {
    await api.shared.post(`/stories/${storyId}/view`);
  },

  async getViewers(storyId: string): Promise<StoryViewer[]> {
    const { data } = await api.shared.get<{ viewers: StoryViewer[] }>(`/stories/${storyId}/viewers`);
    return data.viewers ?? [];
  },

  async remove(storyId: string): Promise<void> {
    await api.shared.delete(`/stories/${storyId}`);
  },
};

export default storyService;
