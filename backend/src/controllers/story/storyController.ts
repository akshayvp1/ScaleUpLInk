import { Request, Response } from "express";
import { inject, injectable } from "tsyringe";

import { IStoryController } from "./interface/IStoryControlller";
import { IStoryService } from "../../services/story/interface/IStoryService";
import { AuthError, AuthErrorCode } from "../../utils/error";

const requireUserId = (req: Request): string => {
  const id = req.user?.id;
  if (!id) throw new AuthError(AuthErrorCode.UNAUTHENTICATED);
  return id;
};

@injectable()
class StoryController implements IStoryController {
  constructor(@inject("StoryService") private readonly storyService: IStoryService) {}

  createStory = async (req: Request, res: Response): Promise<void> => {
    const story = await this.storyService.createStory(requireUserId(req), req.body);
    res.status(201).json({ message: "Story published", story });
  };

  /** GET /stories/feed — grouped stories for the viewer and their connections. */
  getStoryFeed = async (req: Request, res: Response): Promise<void> => {
    const groups = await this.storyService.getStoryFeed(requireUserId(req));
    res.status(200).json({ groups });
  };

  /** GET /stories/:userId/users — one user's active stories (self or a connection). */
  getUserStories = async (req: Request, res: Response): Promise<void> => {
    const group = await this.storyService.getUserStoryGroup(requireUserId(req), String(req.params.userId));
    res.status(200).json({ group });
  };

  markViewed = async (req: Request, res: Response): Promise<void> => {
    await this.storyService.markViewed(String(req.params.storyId), requireUserId(req));
    res.status(200).json({ message: "Story viewed" });
  };

  getViewers = async (req: Request, res: Response): Promise<void> => {
    const viewers = await this.storyService.getViewers(String(req.params.storyId), requireUserId(req));
    res.status(200).json({ viewers });
  };

  deleteStory = async (req: Request, res: Response): Promise<void> => {
    await this.storyService.deleteStory(String(req.params.storyId), requireUserId(req));
    res.status(200).json({ message: "Story deleted" });
  };
}

export default StoryController;
