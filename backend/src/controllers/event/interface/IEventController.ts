import { Request, Response } from "express";

type Handler = (req: Request, res: Response) => Promise<void>;

export default interface IEventController {
  createEvent: Handler;
  getAllEvents: Handler;
  getCompletedEvents: Handler;
  getEventById: Handler;
  getPaidEvents: Handler;
  createdEvents: Handler;
  shareEventToUsers: Handler;
}
