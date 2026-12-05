import { inject, injectable } from "tsyringe";
import { Model, Types } from "mongoose";

import { CreateStoryInput, IStory } from "../../interfaces/IStory";
import { IStoryRepository, PopulatedStory } from "./interface/IStoryRepository";

@injectable()
class StoryRepository implements IStoryRepository {
  constructor(@inject("StoryModel") private readonly storyModel: Model<IStory>) {}

  async create(userId: string, input: CreateStoryInput): Promise<IStory> {
    return this.storyModel.create({ ...input, userId: new Types.ObjectId(userId) });
  }

  /** Unexpired stories for the given users, oldest first (the order they are watched in). */
  async findActiveByUsers(userIds: string[]): Promise<PopulatedStory[]> {
    if (!userIds.length) return [];
    return this.storyModel
      .find({
        userId: { $in: userIds.map((id) => new Types.ObjectId(id)) },
        expiresAt: { $gt: new Date() },
      })
      .populate("userId", "name username profileImage isActive")
      .sort({ createdAt: 1 })
      .lean<PopulatedStory[]>();
  }

  async findById(storyId: string): Promise<IStory | null> {
    return this.storyModel.findById(storyId);
  }

  async addViewer(storyId: string, userId: string): Promise<IStory | null> {
    return this.storyModel.findOneAndUpdate(
      { _id: storyId, expiresAt: { $gt: new Date() } },
      { $addToSet: { viewers: new Types.ObjectId(userId) } },
      { new: true }
    );
  }

  async getViewers(storyId: string) {
    const story = await this.storyModel
      .findById(storyId)
      .select("viewers")
      .populate<{ viewers: Array<{ _id: Types.ObjectId; name: string; profileImage?: string }> }>(
        "viewers",
        "name username profileImage"
      )
      .lean();
    return story?.viewers ?? [];
  }

  async deleteById(storyId: string): Promise<boolean> {
    const deleted = await this.storyModel.findByIdAndDelete(storyId);
    return Boolean(deleted);
  }
}

export default StoryRepository;
