import express from "express";
import container from "../../config/container";
import { authenticate } from "../../middlewares/auth";
import AiController from "../../controllers/ai/aiController";
import { asyncHandler } from "../../utils/asyncHandler";
import { activeCheck } from "./sharedGuards";

const router = express.Router();
const aiController = container.resolve(AiController);
const guard = [authenticate, activeCheck];

router.get("/ai/usage", authenticate, asyncHandler(aiController.usage));
router.post("/ai/assistant", ...guard, asyncHandler(aiController.assistant));
router.post("/ai/post", ...guard, asyncHandler(aiController.writePost));
router.post("/ai/event-description", ...guard, asyncHandler(aiController.writeEventDescription));
router.post("/ai/bio", ...guard, asyncHandler(aiController.writeBio));
router.post("/ai/smart-replies", ...guard, asyncHandler(aiController.smartReplies));

export default router;
