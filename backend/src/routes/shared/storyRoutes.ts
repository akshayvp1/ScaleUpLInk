import express from "express";
import container from "../../config/container";
import { authenticate } from "../../middlewares/auth";
import { requireFeature } from "../../middlewares/featureGate";
import StoryController from "../../controllers/story/storyController";
import { asyncHandler } from "../../utils/asyncHandler";
import { activeCheck } from "./sharedGuards";

const router = express.Router();
const storyController = container.resolve(StoryController);
const guard = [authenticate, activeCheck];

// "/stories/feed" must be registered before "/stories/:storyId".
router.get("/stories/feed", ...guard, asyncHandler(storyController.getStoryFeed));
router.post("/stories", ...guard, requireFeature("stories"), asyncHandler(storyController.createStory));
router.get("/stories/:userId/users", ...guard, asyncHandler(storyController.getUserStories));
router.post("/stories/:storyId/view", ...guard, asyncHandler(storyController.markViewed));
router.post("/stories/:storyId/viewers", ...guard, asyncHandler(storyController.markViewed)); // legacy
router.get("/stories/:storyId/viewers", ...guard, asyncHandler(storyController.getViewers));
router.delete("/stories/:storyId", ...guard, asyncHandler(storyController.deleteStory));

export default router;
