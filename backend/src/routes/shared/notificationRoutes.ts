import express from "express";
import container from "../../config/container";
import { authenticate } from "../../middlewares/auth";
import NotificationController from "../../controllers/notification/notificationController";

const router = express.Router();
const controller = container.resolve(NotificationController);

router.get("/notifications", authenticate, controller.getNotifications.bind(controller));
router.patch(
  "/notifications/:notificationId/read",
  authenticate,
  controller.markAsRead.bind(controller)
);
router.post("/notifications/read-all", authenticate, controller.markAllAsRead.bind(controller));
router.post(
  "/notifications/register-device",
  authenticate,
  controller.registerDevice.bind(controller)
);
router.delete(
  "/notifications/unregister-device/:token",
  authenticate,
  controller.unregisterDevice.bind(controller)
);

export default router;
