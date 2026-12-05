import express from "express";
import container from "../../config/container";
import { getIceServers } from "../../config/rtc";
import { authenticate } from "../../middlewares/auth";
import PlatformController from "../../controllers/platform/platformController";
import { asyncHandler } from "../../utils/asyncHandler";

/** Public platform settings/plans and call (WebRTC) configuration. */
const router = express.Router();
const platformController = container.resolve(PlatformController);

router.get("/settings", asyncHandler(platformController.getPublicSettings));
router.get("/plans", asyncHandler(platformController.getPublicPlans));

router.get("/rtc/ice-servers", authenticate, (_req, res) => {
  res.set("Cache-Control", "private, max-age=300");
  res.status(200).json({ iceServers: getIceServers() });
});

export default router;
