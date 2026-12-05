import { Request, Response } from "express";
import { inject, injectable } from "tsyringe";

import PasswordResetService from "../../services/auth/passwordResetService";

/** HTTP layer for forgot-password; errors flow to the central error handler. */
@injectable()
export default class PasswordResetController {
  constructor(@inject(PasswordResetService) private readonly service: PasswordResetService) {}

  requestCode = async (req: Request, res: Response): Promise<void> => {
    const result = await this.service.requestCode(req.body?.email);
    res.status(200).json({ success: true, message: "We've emailed you a 6-digit code.", ...result });
  };

  verifyCode = async (req: Request, res: Response): Promise<void> => {
    const resetToken = await this.service.verifyCode(req.body?.email, req.body?.otp);
    res.status(200).json({ success: true, message: "Code verified.", resetToken });
  };

  resetPassword = async (req: Request, res: Response): Promise<void> => {
    await this.service.resetPassword(req.body?.email, req.body?.newPassword, req.body?.resetToken);
    res.status(200).json({ success: true, message: "Password changed. You can sign in now." });
  };
}
