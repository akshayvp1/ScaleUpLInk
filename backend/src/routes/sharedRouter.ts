import express from "express";
import authRoutes from "./shared/authRoutes";
import postRoutes from "./shared/postRoutes";
import notificationRoutes from "./shared/notificationRoutes";
import storyRoutes from "./shared/storyRoutes";
import eventRoutes from "./shared/eventRoutes";
import peopleRoutes from "./shared/peopleRoutes";
import connectionRoutes from "./shared/connectionRoutes";
import platformRoutes from "./shared/platformRoutes";
import aiRoutes from "./shared/aiRoutes";

/**
 * Routes mounted at /shared. Each feature lives in ./shared/*; they are
 * mounted in the original registration order and keep their exact paths.
 */
const shared = express.Router();

shared.use(authRoutes);
shared.use(postRoutes);
shared.use(notificationRoutes);
shared.use(storyRoutes);
shared.use(eventRoutes);
shared.use(peopleRoutes);
shared.use(connectionRoutes);
shared.use(platformRoutes);
shared.use(aiRoutes);

export default shared;
