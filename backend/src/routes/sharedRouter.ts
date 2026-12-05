import express from "express";
import { getIceServers } from "../config/rtc";
import container from "../config/container";
import { authenticate } from "../middlewares/auth";
import { isUserActive } from "../middlewares/checkUserStatus";

import AuthController from "../controllers/entrepreneur/authController";
import PostController from "../controllers/post/postController";
import StoryController from "../controllers/story/storyController";
import NotificationController from "../controllers/notification/notificationController";
import { checkUserStatus } from "../controllers/shared/sharedController";

import AuthService from "../services/entrepreneur/authService";
import InvestorService from "../services/investor/investorService";
import EventController from "../controllers/event/eventController";
import AdminAuthService from "../services/admin/adminAuthService";
import SearchController from "../controllers/search/searchController";
import ChatController from "../controllers/chat/chatController";
import ConnectionController from "../controllers/connection/connectionController";
import { asyncHandler } from "../utils/asyncHandler";
import { requireFeature } from "../middlewares/featureGate";
import PlatformController from "../controllers/platform/platformController";
import AiController from "../controllers/ai/aiController";
const shared = express.Router();

// Controllers
const authController = container.resolve(AuthController);
const postController = container.resolve(PostController);
const storyController = container.resolve(StoryController);
const eventController = container.resolve(EventController);
const searchController = container.resolve(SearchController);
const notificationController = container.resolve(NotificationController);
const connectionController = container.resolve(ConnectionController);
const chatController =
  container.resolve(ChatController);
  // Services
const authService = container.resolve(AuthService);
const investorService = container.resolve(InvestorService);
const adminAuthService = container.resolve(AdminAuthService);

// Active-account gate, built once and reused across routes
const activeCheck = isUserActive(authService, investorService);

// ================== Auth Routes ==================
shared.get(
  "/auth/status",
  authenticate,
  checkUserStatus(authService, investorService, adminAuthService)
);
shared.post("/signin", authController.signIn.bind(authController));
shared.post("/googleAuth", authController.googleSignIn.bind(authController));
shared.post("/refresh-token", authController.refreshToken.bind(authController));
shared.post("/forgot-password", authController.otpForgotPassword.bind(authController));
shared.post("/forgot-password-otp", authController.verifyForgotOtp.bind(authController));
shared.post("/change-password", authController.changePassword.bind(authController));
shared.post(
  "/change-old-password",
  authenticate,
  activeCheck,
  authController.changeOldPassword.bind(authController)
);
shared.get("/current-user", authenticate, authController.currentUser.bind(authController));
shared.post("/auth/signout", authController.signOut.bind(authController));
shared.get(
  "/users/:userId",
  authenticate,
  activeCheck,
  authController.getUserById.bind(authController)
);
shared.patch(
  "/addInterests",
  authenticate,
  activeCheck,
  authController.addInterests.bind(authController)
);
shared.patch(
  "/update-data",
  authenticate,
  activeCheck,
  authController.updateData.bind(authController)
);

// ================== Post & Feed Routes ==================
shared.get("/feed", authenticate, activeCheck, asyncHandler(postController.getFeed));
shared.post("/add-post", authenticate, activeCheck, asyncHandler(postController.addPost));
shared.get("/posts", authenticate, activeCheck, asyncHandler(postController.getPost)); // legacy
shared.get("/get-posts", authenticate, activeCheck, asyncHandler(postController.getUserPosts)); // legacy
shared.get("/posts/user/:userId", authenticate, activeCheck, asyncHandler(postController.getPostsByUserId));
shared.get("/posts/:postId", authenticate, activeCheck, asyncHandler(postController.getPostById));
shared.post("/posts/:postId/like", authenticate, activeCheck, asyncHandler(postController.addLike));
shared.post("/posts/:postId/unlike", authenticate, activeCheck, asyncHandler(postController.unLike));
shared.post("/posts/:postId/comment", authenticate, activeCheck, asyncHandler(postController.addComment));
shared.get("/posts/:postId/comments", authenticate, activeCheck, asyncHandler(postController.getComments));
shared.post("/posts/:postId/save", authenticate, activeCheck, asyncHandler(postController.savePost));
shared.post("/posts/:postId/share", authenticate, activeCheck, asyncHandler(postController.sharePost));
shared.post("/posts/:postId/share-to-users", authenticate, activeCheck, asyncHandler(postController.shareToUsers));
shared.get("/posts/:postId/share-details", authenticate, activeCheck, asyncHandler(postController.getShareDetails));
shared.delete("/posts/:postId", authenticate, activeCheck, asyncHandler(postController.deletePost));

// ================== Notification Routes ==================
shared.get(
  "/notifications",
  authenticate,
  notificationController.getNotifications.bind(notificationController)
);
shared.patch(
  "/notifications/:notificationId/read",
  authenticate,
  notificationController.markAsRead.bind(notificationController)
);
shared.post(
  "/notifications/read-all",
  authenticate,
  notificationController.markAllAsRead.bind(notificationController)
);

// ================== Story Routes ==================
// "/stories/feed" must be registered before "/stories/:storyId".
shared.get("/stories/feed", authenticate, activeCheck, asyncHandler(storyController.getStoryFeed));
shared.post("/stories", authenticate, activeCheck, requireFeature("stories"), asyncHandler(storyController.createStory));
shared.get("/stories/:userId/users", authenticate, activeCheck, asyncHandler(storyController.getUserStories));
shared.post("/stories/:storyId/view", authenticate, activeCheck, asyncHandler(storyController.markViewed));
shared.post("/stories/:storyId/viewers", authenticate, activeCheck, asyncHandler(storyController.markViewed)); // legacy
shared.get("/stories/:storyId/viewers", authenticate, activeCheck, asyncHandler(storyController.getViewers));
shared.delete("/stories/:storyId", authenticate, activeCheck, asyncHandler(storyController.deleteStory));

// ================== Event Routes ==================
shared.post("/event-creation", authenticate, activeCheck, requireFeature("events"), asyncHandler(eventController.createEvent));
shared.get("/get-events", authenticate, activeCheck, asyncHandler(eventController.getAllEvents));
shared.get("/completed", authenticate, activeCheck, asyncHandler(eventController.getCompletedEvents));
shared.get("/paid-events", authenticate, activeCheck, asyncHandler(eventController.getPaidEvents));
shared.get("/created-by", authenticate, activeCheck, asyncHandler(eventController.createdEvents));
shared.get("/events/:id", authenticate, activeCheck, asyncHandler(eventController.getEventById));
shared.post("/events/:id/share-to-users", authenticate, activeCheck, asyncHandler(eventController.shareEventToUsers));

shared.get("/search", authenticate, asyncHandler(searchController.searchUsers));
shared.get("/username/check", authenticate, asyncHandler(searchController.checkUsername));
shared.get("/users/by-username/:username", authenticate, asyncHandler(searchController.resolveUsername));
shared.patch("/username", authenticate, activeCheck, asyncHandler(searchController.changeUsername));

// routes/shared.ts (additions)
shared.post(
  "/notifications/register-device",
  authenticate,
  notificationController.registerDevice.bind(notificationController)
);
shared.delete(
  "/notifications/unregister-device/:token",
  authenticate,
  notificationController.unregisterDevice.bind(notificationController)
);

shared.get("/users-list", authenticate, activeCheck, chatController.getUsers);



shared.post(
  "/connections/request",
  authenticate,
  activeCheck,
  connectionController.sendRequest.bind(connectionController)
);
 
shared.post(
  "/connections/:connectionId/respond",
  authenticate,
  activeCheck,
  connectionController.respondToRequest.bind(connectionController)
);
 
shared.post(
  "/connections/:connectionId/cancel",
  authenticate,
  activeCheck,
  connectionController.cancelRequest.bind(connectionController)
);
 
shared.delete(
  "/connections/:userId",
  authenticate,
  activeCheck,
  connectionController.removeConnection.bind(connectionController)
);
 
shared.get(
  "/connections/status/:userId",
  authenticate,
  activeCheck,
  connectionController.getStatus.bind(connectionController)
);
 
shared.get(
  "/connections/pending",
  authenticate,
  activeCheck,
  connectionController.getPendingRequests.bind(connectionController)
);
 
shared.get(
  "/connections",
  authenticate,
  activeCheck,
  connectionController.getConnections.bind(connectionController)
);
 
shared.get(
  "/connections/list/:userId",
  authenticate,
  activeCheck,
  connectionController.getConnectionsForUser.bind(connectionController)
);


// ================== Platform (public) ==================
const platformController = container.resolve(PlatformController);
shared.get("/settings", asyncHandler(platformController.getPublicSettings));
shared.get("/plans", asyncHandler(platformController.getPublicPlans));

// ================== Calls ==================
shared.get("/rtc/ice-servers", authenticate, (_req, res) => {
  res.set("Cache-Control", "private, max-age=300");
  res.status(200).json({ iceServers: getIceServers() });
});

// ================== AI ==================
const aiController = container.resolve(AiController);
shared.get("/ai/usage", authenticate, asyncHandler(aiController.usage));
shared.post("/ai/assistant", authenticate, activeCheck, asyncHandler(aiController.assistant));
shared.post("/ai/post", authenticate, activeCheck, asyncHandler(aiController.writePost));
shared.post("/ai/event-description", authenticate, activeCheck, asyncHandler(aiController.writeEventDescription));
shared.post("/ai/bio", authenticate, activeCheck, asyncHandler(aiController.writeBio));
shared.post("/ai/smart-replies", authenticate, activeCheck, asyncHandler(aiController.smartReplies));

export default shared;