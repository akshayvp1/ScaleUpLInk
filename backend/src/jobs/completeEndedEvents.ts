import { container } from "tsyringe";
import EventService from "../services/event/eventService";

const CHECK_INTERVAL_MS = 15 * 60 * 1000;

/**
 * Marks approved events as "completed" once their end time has passed.
 * Listing endpoints already hide ended events, so this keeps the stored
 * status (and the admin dashboard) accurate.
 */
export const startEventCompletionJob = (): void => {
  const eventService = container.resolve(EventService);

  const run = async () => {
    try {
      const completed = await eventService.completeEndedEvents();
      if (completed > 0) console.log(`[events] Marked ${completed} event(s) as completed.`);
    } catch (error) {
      console.error("[events] Failed to complete ended events:", error);
    }
  };

  void run();
  setInterval(run, CHECK_INTERVAL_MS).unref();
};
