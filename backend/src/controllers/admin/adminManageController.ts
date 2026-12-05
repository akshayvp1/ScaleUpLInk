import { Request, Response } from "express";
import { injectable, inject } from "tsyringe";
import { Server } from "socket.io";

import { IAdminManageController } from "./interface/IAdminManageController";
import AdminManageService from "../../services/admin/adminMangeService";
import { AdminListQuery } from "../../services/admin/interface/IAdminManageService";
import { parsePageQuery, queryString } from "../../utils/pagination";

const listQuery = (req: Request): AdminListQuery => ({
  ...parsePageQuery(req, 20, 100),
  search: queryString(req.query.search),
  status: queryString(req.query.status),
  role: queryString(req.query.role),
});

@injectable()
class AdminMangeControllers implements IAdminManageController {
  constructor(@inject("AdminManageService") private readonly adminService: AdminManageService) {}

  getStats = async (_req: Request, res: Response): Promise<void> => {
    res.status(200).json({ data: await this.adminService.getStats() });
  };

  // ---------------------------------------------------------------- users

  getUsers = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json({ data: await this.adminService.listUsers(listQuery(req)) });
  };

  blockUser = async (req: Request, res: Response): Promise<void> => {
    const userId = String(req.params.userId);
    await this.adminService.setUserBlocked(userId, true);

    // Kick the user's live sockets so the block takes effect immediately.
    const io = req.app.get("io") as Server | undefined;
    io?.in(userId).disconnectSockets(true);

    res.status(200).json({ message: "User blocked" });
  };

  unblockUser = async (req: Request, res: Response): Promise<void> => {
    await this.adminService.setUserBlocked(String(req.params.userId), false);
    res.status(200).json({ message: "User unblocked" });
  };

  // --------------------------------------------------------------- events

  getAllEvents = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json({ data: await this.adminService.listEvents(listQuery(req)) });
  };

  approveEvent = async (req: Request, res: Response): Promise<void> => {
    await this.adminService.approveEvent(String(req.params.eventId));
    res.status(200).json({ message: "Event approved" });
  };

  rejectEvent = async (req: Request, res: Response): Promise<void> => {
    await this.adminService.rejectEvent(String(req.params.eventId), req.body?.reason);
    res.status(200).json({ message: "Event rejected" });
  };

  // ---------------------------------------------------------------- posts

  getPosts = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json({ data: await this.adminService.listPosts(listQuery(req)) });
  };

  setPostStatus = async (req: Request, res: Response): Promise<void> => {
    await this.adminService.setPostStatus(String(req.params.postId), req.body?.status);
    res.status(200).json({ message: "Post updated" });
  };

  deletePost = async (req: Request, res: Response): Promise<void> => {
    await this.adminService.deletePost(String(req.params.postId));
    res.status(200).json({ message: "Post deleted" });
  };

  // -------------------------------------------------------------- stories

  getStories = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json({ data: await this.adminService.listStories(listQuery(req)) });
  };

  deleteStory = async (req: Request, res: Response): Promise<void> => {
    await this.adminService.deleteStory(String(req.params.storyId));
    res.status(200).json({ message: "Story deleted" });
  };

  // -------------------------------------------------------- subscriptions

  getSubscriptions = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json({ data: await this.adminService.listSubscriptionPayments(listQuery(req)) });
  };
}

export default AdminMangeControllers;
