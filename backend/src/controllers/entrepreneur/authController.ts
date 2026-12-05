import { NextFunction, Request, Response } from "express";
import { inject, injectable } from "tsyringe";
import AuthService from "../../services/entrepreneur/authService";
import { IAuthController } from "./interface/IAuthController";
import { verifyRefreshToken, refreshAccessToken } from "../../utils/jwt";
import { IUser } from "../../interfaces/IUser";
import ConnectionService from "../../services/connection/connectionService";
import {
  handleChangeOldPassword,
  handleGetUserById,
  handleProfileUpdate,
} from "./auth/accountHandlers";
import { refreshCookieClearOptions } from "../../utils/refreshCookie";
import { sendAuthError, setRefreshCookie } from "./auth/authHttp";

@injectable()
class AuthController implements IAuthController {
  constructor(
    @inject("AuthService") private authService: AuthService,
    @inject("ConnectionService") private connectionService: ConnectionService
  ) {}

  /** Registration step 1: validates and emails an OTP. */
  register = async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.body) throw new Error("Body is empty");
      const response = await this.authService.register(req.body);
      res.status(200).json({ response });
    } catch (error) {
      sendAuthError(res, error);
    }
  };

  resendOtp = async (req: Request, res: Response): Promise<void> => {
    try {
      await this.authService.resendOtp(req.body.email);
      res.status(200).json({ success: true, message: "OTP sent successfully" });
    } catch (error) {
      sendAuthError(res, error);
    }
  };

  verifyOTP = async (req: Request, res: Response): Promise<void> => {
    try {
      const { email, otp } = req.body;
      res.status(200).json(await this.authService.verifyOTP(email, otp));
    } catch (error) {
      sendAuthError(res, error);
    }
  };

  signIn = async (req: Request, res: Response): Promise<void> => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        res.status(400).json({ success: false, message: "Email and password are required." });
        return;
      }

      const result = await this.authService.signIn(email, password);
      if (!result.isMatch) {
        res.status(400).json({
          success: false,
          message: result.message || "Incorrect email or password.",
        });
        return;
      }

      setRefreshCookie(res, result.refreshToken);
      res.status(200).json({
        success: true,
        accessToken: result.accessToken,
        user: result.user,
        message: "Verification completed.",
      });
    } catch (error) {
      sendAuthError(res, error);
    }
  };

  signOut = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      res.clearCookie("refreshToken", refreshCookieClearOptions());
      res.status(200).json({ message: "User signed out successfully" });
    } catch (error) {
      next(error);
    }
  };

  googleSignIn = async (req: Request, res: Response): Promise<void> => {
    try {
      const { credential } = req.body;
      if (!credential) {
        res.status(400).json({ message: "Google credential is required." });
        return;
      }

      const { user, accessToken, refreshToken, partialUser } =
        await this.authService.googleSignIn(credential);
      if (partialUser) {
        res.status(200).json({ user, partialUser });
        return;
      }

      setRefreshCookie(res, refreshToken);
      res.status(200).json({ user, accessToken, partialUser });
    } catch (error) {
      console.error("Google Sign-In Controller Error:", error);
      res.status(500).json({ message: "Failed to authenticate via Google." });
    }
  };

  async refreshToken(req: Request, res: Response): Promise<void> {
    try {
      const refreshToken = req.cookies?.refreshToken;
      if (!refreshToken) {
        res.status(401).json({ message: "Refresh token is required" });
        return;
      }

      await verifyRefreshToken(refreshToken);
      res.status(200).json({
        accessToken: refreshAccessToken(refreshToken),
        message: "Access token refreshed successfully",
      });
    } catch (error) {
      res.status(403).json({
        message: (error as Error).message || "Invalid or expired refresh token",
      });
    }
  }

  /** Completes a Google sign-up (role/profile step) and signs the user in. */
  setEntrepreneurRole = async (req: Request, res: Response): Promise<void> => {
    try {
      const { userData } = req.body as { userData?: Partial<IUser> };
      if (!userData) {
        res.status(400).json({ message: "User data is required." });
        return;
      }
      const { user, accessToken, refreshToken } =
        await this.authService.setEntrepreneurRole({ userData });
      setRefreshCookie(res, refreshToken);
      res.status(200).json({ user, accessToken });
    } catch (error) {
      sendAuthError(res, error);
    }
  };

  addInterests = (req: Request, res: Response): Promise<void> =>
    handleProfileUpdate(this.authService, "addInterests", "Interests added successfully", req, res);

  updateData = (req: Request, res: Response): Promise<void> =>
    handleProfileUpdate(this.authService, "updateData", "Updated successfully", req, res);

  async getUserById(req: Request, res: Response): Promise<void> {
    return handleGetUserById(this.authService, this.connectionService, req, res);
  }

  async currentUser(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ message: "Unauthorized" });
        return;
      }
      res.status(200).json({ user: await this.authService.getUser(userId) });
    } catch (error) {
      sendAuthError(res, error);
    }
  }

  async changeOldPassword(req: Request, res: Response): Promise<void> {
    return handleChangeOldPassword(this.authService, req, res);
  }
}

export default AuthController;
