import { Request, Response } from "express";
import { inject, injectable } from "tsyringe";
import { Server } from "socket.io";
import { Types } from "mongoose";

import EventService from "../../services/event/eventService";
import ChatService from "../../services/chat/chatService";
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
    @inject("EventService") private readonly eventService: EventService,
    @inject("ChatService") private readonly chatService: ChatService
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

  shareEventToUsers = async (req: Request, res: Response): Promise<void> => {
    try {
      const senderId = req.user?.id;
      const rawEventId = req.params.id;
      const eventId = Array.isArray(rawEventId) ? rawEventId[0] : rawEventId;
      const { userIds } = req.body as { userIds?: string[] };

      if (!senderId) {
        res.status(401).json({ success: false, message: "Unauthorized" });
        return;
      }

      if (!eventId || !Types.ObjectId.isValid(eventId)) {
        res.status(400).json({ success: false, message: "Invalid event id" });
        return;
      }

      if (!Array.isArray(userIds) || userIds.length === 0) {
        res.status(400).json({
          success: false,
          message: "Select at least one person to share with",
        });
        return;
      }

      const uniqueUserIds = [
        ...new Set(
          userIds.filter(
            (id) =>
              typeof id === "string" &&
              id !== senderId &&
              Types.ObjectId.isValid(id)
          )
        ),
      ].slice(0, 50);

      if (uniqueUserIds.length === 0) {
        res.status(400).json({
          success: false,
          message: "Select at least one valid person to share with",
        });
        return;
      }

      const io = req.app.get("io") as Server | undefined;
      let sharedCount = 0;
      let lastError: unknown = null;

      for (const receiverId of uniqueUserIds) {
        try {
          const saved = await this.chatService.saveMessage(senderId, receiverId, {
            text: "",
            type: "event",
            eventId,
          });

          sharedCount += 1;

          if (!io) continue;

          const payload = {
            _id: saved._id.toString(),
            senderId,
            receiverId,
            text: saved.text,
            type: "event",
            eventId: saved.eventId,
            eventTitle: saved.eventTitle,
            eventImage: saved.eventImage,
            eventStartDate: saved.eventStartDate,
            eventStartTime: saved.eventStartTime,
            eventVenue: saved.eventVenue,
            eventCity: saved.eventCity,
            seen: false,
            createdAt: saved.createdAt,
          };

          io.to(receiverId).emit("receive_message", payload);
          io.to(senderId).emit("message_sent", payload);
        } catch (error) {
          lastError = error;
          if (
            !(error instanceof Error) ||
            error.message !== "NOT_CONNECTED"
          ) {
            console.error("Failed to share event in chat:", error);
          }
        }
      }

      if (sharedCount === 0) {
        const message =
          lastError instanceof Error &&
          lastError.message !== "NOT_CONNECTED" &&
          lastError.message !== ""
            ? lastError.message
            : "You can only share events with people you are connected with.";

        res.status(400).json({ success: false, message });
        return;
      }

      res.status(200).json({ success: true, sharedCount });
    } catch (error) {
      console.error("Error sharing event to users:", error);
      res.status(500).json({ success: false, message: "Failed to share event" });
    }
  };
}

export default EventController;
