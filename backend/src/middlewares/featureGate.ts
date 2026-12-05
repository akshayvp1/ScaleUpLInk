import { NextFunction, Request, Response } from "express";
import { container } from "tsyringe";

import type SettingsService from "../services/platform/settingsService";
import { ForbiddenError } from "../utils/error";

type Gate = "signups" | "stories" | "events";

const MESSAGES: Record<Gate, string> = {
  signups: "New sign-ups are paused right now. Please try again later.",
  stories: "Stories are currently turned off.",
  events: "Event creation is currently turned off.",
};

/** Blocks a route when an admin has switched the matching feature off in Settings. */
export const requireFeature =
  (gate: Gate) =>
  async (_req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const settings = await container.resolve<SettingsService>("SettingsService").getSettings();
      const enabled =
        gate === "signups" ? settings.general.allowSignups : gate === "stories" ? settings.features.stories : settings.features.events;
      next(enabled ? undefined : new ForbiddenError(MESSAGES[gate]));
    } catch (error) {
      next(error);
    }
  };
