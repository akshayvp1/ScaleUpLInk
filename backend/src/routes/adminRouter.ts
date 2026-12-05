import express from "express";
import { container } from "tsyringe";

import AdminAuthController from "../controllers/admin/adminAuthController";
import AdminMangeControllers from "../controllers/admin/adminManageController";
import AuthController from "../controllers/entrepreneur/authController";
import { adminAuthenticate } from "../middlewares/adminAuth";
import { asyncHandler } from "../utils/asyncHandler";
import PlatformController from "../controllers/platform/platformController";

const admin = express.Router();
const adminAuthController = container.resolve(AdminAuthController);
const manage = container.resolve(AdminMangeControllers);
const authController = container.resolve(AuthController);

// ---------------------------------------------------------------- public
admin.post("/signin", adminAuthController.signIn.bind(adminAuthController));
admin.post("/auth/signout", adminAuthController.signOut.bind(adminAuthController));
admin.post("/refresh-token", authController.refreshToken.bind(authController));

// ------------------------------------------------- everything below: admins only
admin.use(adminAuthenticate);

admin.get("/stats", asyncHandler(manage.getStats));

admin.get("/users", asyncHandler(manage.getUsers));
admin.get("/get-users", asyncHandler(manage.getUsers)); // legacy path
admin.patch("/users/:userId/block", asyncHandler(manage.blockUser));
admin.patch("/users/:userId/unblock", asyncHandler(manage.unblockUser));
admin.patch("/block-user/:userId", asyncHandler(manage.blockUser)); // legacy path
admin.patch("/unblock-user/:userId", asyncHandler(manage.unblockUser)); // legacy path

admin.get("/events", asyncHandler(manage.getAllEvents));
admin.patch("/events/:eventId/approve", asyncHandler(manage.approveEvent));
admin.patch("/events/:eventId/reject", asyncHandler(manage.rejectEvent));
admin.patch("/events/:eventId/unapprove", asyncHandler(manage.rejectEvent)); // legacy path

admin.get("/posts", asyncHandler(manage.getPosts));
admin.patch("/posts/:postId/status", asyncHandler(manage.setPostStatus));
admin.delete("/posts/:postId", asyncHandler(manage.deletePost));

admin.get("/stories", asyncHandler(manage.getStories));
admin.delete("/stories/:storyId", asyncHandler(manage.deleteStory));

admin.get("/subscriptions", asyncHandler(manage.getSubscriptions));

// Platform settings and subscription plans (fully admin-managed)
const platform = container.resolve(PlatformController);
admin.get("/settings", asyncHandler(platform.getAdminSettings));
admin.put("/settings", asyncHandler(platform.updateSettings));
admin.get("/plans", asyncHandler(platform.listPlans));
admin.post("/plans", asyncHandler(platform.createPlan));
admin.patch("/plans/:planId", asyncHandler(platform.updatePlan));
admin.delete("/plans/:planId", asyncHandler(platform.deletePlan));

export default admin;
