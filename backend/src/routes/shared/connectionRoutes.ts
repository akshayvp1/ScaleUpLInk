import express from "express";
import container from "../../config/container";
import { authenticate } from "../../middlewares/auth";
import ConnectionController from "../../controllers/connection/connectionController";
import { activeCheck } from "./sharedGuards";

const router = express.Router();
const controller = container.resolve(ConnectionController);
const guard = [authenticate, activeCheck];

router.post("/connections/request", ...guard, controller.sendRequest.bind(controller));
router.post(
  "/connections/:connectionId/respond",
  ...guard,
  controller.respondToRequest.bind(controller)
);
router.post(
  "/connections/:connectionId/cancel",
  ...guard,
  controller.cancelRequest.bind(controller)
);
router.delete("/connections/:userId", ...guard, controller.removeConnection.bind(controller));
router.get("/connections/status/:userId", ...guard, controller.getStatus.bind(controller));
router.get("/connections/pending", ...guard, controller.getPendingRequests.bind(controller));
router.get("/connections", ...guard, controller.getConnections.bind(controller));
router.get(
  "/connections/list/:userId",
  ...guard,
  controller.getConnectionsForUser.bind(controller)
);

export default router;
