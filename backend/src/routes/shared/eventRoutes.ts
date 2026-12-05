import express from "express";
import container from "../../config/container";
import { authenticate } from "../../middlewares/auth";
import { requireFeature } from "../../middlewares/featureGate";
import EventController from "../../controllers/event/eventController";
import { asyncHandler } from "../../utils/asyncHandler";
import { activeCheck } from "./sharedGuards";

const router = express.Router();
const eventController = container.resolve(EventController);
const guard = [authenticate, activeCheck];

router.post(
  "/event-creation",
  ...guard,
  requireFeature("events"),
  asyncHandler(eventController.createEvent)
);
router.get("/get-events", ...guard, asyncHandler(eventController.getAllEvents));
router.get("/completed", ...guard, asyncHandler(eventController.getCompletedEvents));
router.get("/paid-events", ...guard, asyncHandler(eventController.getPaidEvents));
router.get("/created-by", ...guard, asyncHandler(eventController.createdEvents));
router.get("/events/:id", ...guard, asyncHandler(eventController.getEventById));

export default router;
