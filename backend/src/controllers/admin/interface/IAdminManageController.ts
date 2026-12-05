import { Request, Response } from "express";

type Handler = (req: Request, res: Response) => Promise<void>;

export interface IAdminManageController {
  getStats: Handler;
  getUsers: Handler;
  blockUser: Handler;
  unblockUser: Handler;
  getAllEvents: Handler;
  approveEvent: Handler;
  rejectEvent: Handler;
  getPosts: Handler;
  setPostStatus: Handler;
  deletePost: Handler;
  getStories: Handler;
  deleteStory: Handler;
  getSubscriptions: Handler;
}
