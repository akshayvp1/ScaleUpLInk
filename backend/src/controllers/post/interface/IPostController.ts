import { Request, Response } from "express";

type Handler = (req: Request, res: Response) => Promise<void>;

export interface IPostController {
  addPost: Handler;
  getFeed: Handler;
  getPostById: Handler;
  getPostsByUserId: Handler;
  addLike: Handler;
  unLike: Handler;
  addComment: Handler;
  getComments: Handler;
  savePost: Handler;
  sharePost: Handler;
  shareToUsers: Handler;
  deletePost: Handler;
}
