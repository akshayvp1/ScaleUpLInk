import { EventDocument, RawEventProps } from "../../../interfaces/IEvent";

export type EventListScope = "upcoming" | "past";

export default interface IEventService {
  createEvent(currentUserId: string, data: unknown): Promise<EventDocument>;
  getEvents(scope: EventListScope): Promise<RawEventProps[]>;
  getEventForViewer(eventId: string, viewerId: string, viewerRole?: string): Promise<RawEventProps | null>;
  getPaidEvents(userId: string): Promise<RawEventProps[]>;
  createdEvents(userId: string): Promise<RawEventProps[]>;
  completeEndedEvents(now?: Date): Promise<number>;
}
