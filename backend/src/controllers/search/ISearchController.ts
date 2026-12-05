import { Request, Response } from "express";

export interface ISearchController {
  searchUsers(req: Request, res: Response): Promise<void>;
  checkUsername(req: Request, res: Response): Promise<void>;
  changeUsername(req: Request, res: Response): Promise<void>;
  resolveUsername(req: Request, res: Response): Promise<void>;
}
