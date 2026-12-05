import { inject, injectable } from "tsyringe";
import { Types } from "mongoose";

import { IStoryService } from "./interface/IStoryService";
import { IStoryRepository, PopulatedStory } from "../../repositories/story/interface/IStoryRepository";
import { IConnectionRepository } from "../../repositories/connection/interface/IConnectionRepository";
import { CreateStoryInput, IStory, StoryGroup } from "../../interfaces/IStory";
import { BadRequestError, ForbiddenError, NotFoundError } from "../../utils/error";

const IMAGE_STORY_SECONDS = 5;
const MAX_VIDEO_STORY_SECONDS = 60;

const assertObjectId = (value: string, label: string): string => {
  if (!Types.ObjectId.isValid(value)) throw new BadRequestError(`Invalid ${label}`);
  return value;
};

export const parseCreateStoryInput = (body: unknown): CreateStoryInput => {
  const raw = (body ?? {}) as Record<string, unknown>;

  if (typeof raw.media !== "string" || !/^https:\/\/\S+$/i.test(raw.media)) {
    throw new BadRequestError("Story media must be a valid https URL");
  }

  const mediaType = raw.mediaType === "video" ? "video" : "image";

  let caption: string | undefined;
  if (typeof raw.caption === "string" && raw.caption.trim()) {
    caption = raw.caption.trim();
    if (caption.length > 300) throw new BadRequestError("Caption cannot exceed 300 characters");
  }

  let duration = IMAGE_STORY_SECONDS;
  if (mediaType === "video") {
    const seconds = Number(raw.duration);
    duration = Number.isFinite(seconds) && seconds > 0 ? Math.min(Math.ceil(seconds), MAX_VIDEO_STORY_SECONDS) : 15;
  }

  return { media: raw.media, mediaType, caption, duration };
};

@injectable()
class StoryService implements IStoryService {
  constructor(
    @inject("StoryRepository") private readonly storyRepository: IStoryRepository,
    @inject("IConnectionRepository") private readonly connectionRepository: IConnectionRepository
  ) {}

  async createStory(userId: string, body: unknown): Promise<IStory> {
    return this.storyRepository.create(userId, parseCreateStoryInput(body));
  }

  /**
   * Stories from the viewer and their accepted connections, grouped per user.
   * Order: own stories, then users with unseen stories, then fully watched ones.
   */
  async getStoryFeed(viewerId: string): Promise<StoryGroup[]> {
    const connectionIds = await this.connectionRepository.getConnectedUserIds(viewerId);
    const stories = await this.storyRepository.findActiveByUsers([viewerId, ...connectionIds]);
    const groups = this.groupStories(stories, viewerId);

    return groups.sort((a, b) => {
      if (a.isOwn !== b.isOwn) return a.isOwn ? -1 : 1;
      if (a.hasUnseen !== b.hasUnseen) return a.hasUnseen ? -1 : 1;
      const latestA = a.stories[a.stories.length - 1]?.createdAt.getTime() ?? 0;
      const latestB = b.stories[b.stories.length - 1]?.createdAt.getTime() ?? 0;
      return latestB - latestA;
    });
  }

  async getUserStoryGroup(viewerId: string, userId: string): Promise<StoryGroup | null> {
    assertObjectId(userId, "user id");
    if (userId !== viewerId) {
      const connection = await this.connectionRepository.findBetween(viewerId, userId);
      if (connection?.status !== "accepted") return null;
    }
    const stories = await this.storyRepository.findActiveByUsers([userId]);
    return this.groupStories(stories, viewerId)[0] ?? null;
  }

  async markViewed(storyId: string, viewerId: string): Promise<void> {
    const story = await this.storyRepository.addViewer(assertObjectId(storyId, "story id"), viewerId);
    if (!story) throw new NotFoundError("Story not found or expired");
  }

  async getViewers(storyId: string, requesterId: string) {
    const story = await this.getOwnedStory(storyId, requesterId);
    const viewers = await this.storyRepository.getViewers(story._id.toString());
    return viewers
      .filter((viewer) => viewer._id.toString() !== requesterId)
      .map((viewer) => ({ _id: viewer._id.toString(), name: viewer.name, profileImage: viewer.profileImage }));
  }

  async deleteStory(storyId: string, requesterId: string): Promise<void> {
    const story = await this.getOwnedStory(storyId, requesterId);
    await this.storyRepository.deleteById(story._id.toString());
  }

  // ---------------------------------------------------------------------------

  private async getOwnedStory(storyId: string, requesterId: string): Promise<IStory> {
    const story = await this.storyRepository.findById(assertObjectId(storyId, "story id"));
    if (!story) throw new NotFoundError("Story not found");
    if (story.userId.toString() !== requesterId) throw new ForbiddenError("This is not your story");
    return story;
  }

  private groupStories(stories: PopulatedStory[], viewerId: string): StoryGroup[] {
    const groups = new Map<string, StoryGroup>();

    for (const story of stories) {
      const author = story.userId;
      if (!author || author.isActive === false) continue;

      const authorId = author._id.toString();
      let group = groups.get(authorId);
      if (!group) {
        group = {
          user: { _id: authorId, name: author.name, profileImage: author.profileImage },
          isOwn: authorId === viewerId,
          hasUnseen: false,
          stories: [],
        };
        groups.set(authorId, group);
      }

      const viewers = (story.viewers ?? []).map((id) => id.toString());
      const viewed = group.isOwn || viewers.includes(viewerId);
      if (!viewed) group.hasUnseen = true;

      group.stories.push({
        _id: story._id.toString(),
        media: story.media,
        mediaType: story.mediaType ?? "image",
        caption: story.caption,
        duration: story.duration ?? IMAGE_STORY_SECONDS,
        createdAt: story.createdAt,
        expiresAt: story.expiresAt,
        viewed,
        viewerCount: viewers.filter((id) => id !== authorId).length,
      });
    }

    return [...groups.values()];
  }
}

export default StoryService;
