import express from "express";
import container from "../../config/container";
import { authenticate } from "../../middlewares/auth";
import AuthController from "../../controllers/entrepreneur/authController";
import PasswordResetController from "../../controllers/auth/passwordResetController";
import { checkUserStatus } from "../../controllers/shared/sharedController";
import { asyncHandler } from "../../utils/asyncHandler";
import { activeCheck, adminAuthService, authService, investorService } from "./sharedGuards";

const router = express.Router();
const authController = container.resolve(AuthController);
const passwordResetController = container.resolve(PasswordResetController);

router.get(
  "/auth/status",
  authenticate,
  checkUserStatus(authService, investorService, adminAuthService)
);
router.post("/signin", authController.signIn.bind(authController));
router.post("/googleAuth", authController.googleSignIn.bind(authController));
router.post("/refresh-token", authController.refreshToken.bind(authController));
router.post("/forgot-password", asyncHandler(passwordResetController.requestCode));
router.post("/forgot-password-otp", asyncHandler(passwordResetController.verifyCode));
router.post("/change-password", asyncHandler(passwordResetController.resetPassword));
router.post(
  "/change-old-password",
  authenticate,
  activeCheck,
  authController.changeOldPassword.bind(authController)
);
router.get("/current-user", authenticate, authController.currentUser.bind(authController));
router.post("/auth/signout", authController.signOut.bind(authController));
router.get("/users/:userId", authenticate, activeCheck, authController.getUserById.bind(authController));
router.patch("/addInterests", authenticate, activeCheck, authController.addInterests.bind(authController));
router.patch("/update-data", authenticate, activeCheck, authController.updateData.bind(authController));

export default router;
