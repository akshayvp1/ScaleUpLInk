import { Request, Response } from "express";
import type AuthService from "../../../services/entrepreneur/authService";
import type ConnectionService from "../../../services/connection/connectionService";
import { buildUserView } from "../../../utils/userVisibility";
import { sendAuthError } from "./authHttp";

/** Handlers for the signed-in user's own account and for viewing other profiles. */

type ProfileUpdateMethod = "addInterests" | "updateData";

/** Shared body for PATCH /addInterests and PATCH /update-data. */
export const handleProfileUpdate = async (
  authService: AuthService,
  method: ProfileUpdateMethod,
  successMessage: string,
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.body) {
      res.status(400).json({ message: "Invalid input data" });
      return;
    }
    const user = await authService[method](req.body, req.user);
    res.status(200).json({ message: successMessage, user });
  } catch (error) {
    console.error(`Error in ${method}:`, error);
    sendAuthError(res, error);
  }
};

/** Investor profiles are only shown in full to the owner or their connections. */
export const handleGetUserById = async (
  authService: AuthService,
  connectionService: ConnectionService,
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.params.userId as string;
    if (!userId) {
      res.status(400).json({ message: "User ID is required" });
      return;
    }

    const user = await authService.getUser(userId);
    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    const viewerId = req.user?.id;
    const canViewFullProfile =
      user.role === "investor" && viewerId && viewerId !== userId
        ? await connectionService.areConnected(viewerId, userId)
        : true;

    res.status(200).json({ user: buildUserView(user, canViewFullProfile) });
  } catch (error) {
    console.error("Error fetching user:", error);
    res.status(500).json({ message: "An error occurred while retrieving the user" });
  }
};

export const handleChangeOldPassword = async (
  authService: AuthService,
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      res.status(400).json({ message: "currentPassword and new password are required" });
      return;
    }

    const email = req.user?.email as string;
    const updated = await authService.changeOldPassword(email, currentPassword, newPassword);
    if (!updated) {
      res.status(400).json({ message: "Failed to update password" });
      return;
    }
    res.status(200).json({ success: true, message: "Password changed successfully" });
  } catch (error) {
    console.error("Error in changePassword:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
