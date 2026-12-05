import { Request, Response } from "express";
import { inject, injectable } from "tsyringe";

import EventService from "../../services/event/eventService";
import IEventController from "./interface/IEventController";
import { AuthError, AuthErrorCode, NotFoundError } from "../../utils/error";

const requireUserId = (req: Request): string => {
  const id = req.user?.id;
  if (!id) throw new AuthError(AuthErrorCode.UNAUTHENTICATED);
  return id;
};

@injectable()
class EventController implements IEventController {
  constructor(
    @inject("EventService") private readonly eventService: EventService
  ) {}

  createEvent = async (req: Request, res: Response): Promise<void> => {
    const event = await this.eventService.createEvent(requireUserId(req), req.body);
    res.status(201).json({
      success: true,
      message: "Event submitted. It will be published once an admin approves it.",
      data: event,
    });
  };

  /** GET /get-events?scope=upcoming|past (defaults to upcoming). */
  getAllEvents = async (req: Request, res: Response): Promise<void> => {
    const scope = req.query.scope === "past" ? "past" : "upcoming";
    const events = await this.eventService.getEvents(scope);
    res.status(200).json({ success: true, data: events });
  };

  getCompletedEvents = async (_req: Request, res: Response): Promise<void> => {
    const events = await this.eventService.getEvents("past");
    res.status(200).json({ success: true, data: events });
  };

  getEventById = async (req: Request, res: Response): Promise<void> => {
    const event = await this.eventService.getEventForViewer(String(req.params.id), requireUserId(req), req.user?.role);
    if (!event) throw new NotFoundError("Event not found");
    res.status(200).json({ success: true, data: event });
  };

  getPaidEvents = async (req: Request, res: Response): Promise<void> => {
    const events = await this.eventService.getPaidEvents(requireUserId(req));
    res.status(200).json({ success: true, data: events });
  };

  createdEvents = async (req: Request, res: Response): Promise<void> => {
    const events = await this.eventService.createdEvents(requireUserId(req));
    res.status(200).json({ success: true, data: events });
  };

}

export default EventController;
