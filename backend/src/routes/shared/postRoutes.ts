import express from "express";
import container from "../../config/container";
import { authenticate } from "../../middlewares/auth";
import PostController from "../../controllers/post/postController";
import { asyncHandler } from "../../utils/asyncHandler";
import { activeCheck } from "./sharedGuards";

const router = express.Router();
const postController = container.resolve(PostController);
const guard = [authenticate, activeCheck];

router.get("/feed", ...guard, asyncHandler(postController.getFeed));
router.post("/add-post", ...guard, asyncHandler(postController.addPost));
router.get("/posts", ...guard, asyncHandler(postController.getPost)); // legacy
router.get("/get-posts", ...guard, asyncHandler(postController.getUserPosts)); // legacy
router.get("/posts/user/:userId", ...guard, asyncHandler(postController.getPostsByUserId));
router.get("/posts/:postId", ...guard, asyncHandler(postController.getPostById));
router.post("/posts/:postId/like", ...guard, asyncHandler(postController.addLike));
router.post("/posts/:postId/unlike", ...guard, asyncHandler(postController.unLike));
router.post("/posts/:postId/comment", ...guard, asyncHandler(postController.addComment));
router.get("/posts/:postId/comments", ...guard, asyncHandler(postController.getComments));
router.post("/posts/:postId/save", ...guard, asyncHandler(postController.savePost));
router.post("/posts/:postId/share", ...guard, asyncHandler(postController.sharePost));
router.post("/posts/:postId/share-to-users", ...guard, asyncHandler(postController.shareToUsers));
router.get("/posts/:postId/share-details", ...guard, asyncHandler(postController.getShareDetails));
router.delete("/posts/:postId", ...guard, asyncHandler(postController.deletePost));

export default router;
