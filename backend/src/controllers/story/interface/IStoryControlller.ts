import { Request, Response } from "express";

type Handler = (req: Request, res: Response) => Promise<void>;

export interface IStoryController {
  createStory: Handler;
  getStoryFeed: Handler;
  getUserStories: Handler;
  markViewed: Handler;
  getViewers: Handler;
  deleteStory: Handler;
}
