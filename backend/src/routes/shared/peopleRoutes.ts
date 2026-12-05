import express from "express";
import container from "../../config/container";
import { authenticate } from "../../middlewares/auth";
import SearchController from "../../controllers/search/searchController";
import ChatController from "../../controllers/chat/chatController";
import { asyncHandler } from "../../utils/asyncHandler";
import { activeCheck } from "./sharedGuards";

/** User search, usernames and the user directory. */
const router = express.Router();
const searchController = container.resolve(SearchController);
const chatController = container.resolve(ChatController);

router.get("/search", authenticate, asyncHandler(searchController.searchUsers));
router.get("/username/check", authenticate, asyncHandler(searchController.checkUsername));
router.get("/users/by-username/:username", authenticate, asyncHandler(searchController.resolveUsername));
router.patch("/username", authenticate, activeCheck, asyncHandler(searchController.changeUsername));
router.get("/users-list", authenticate, activeCheck, chatController.getUsers);

export default router;
