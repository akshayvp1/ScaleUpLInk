import { inject, injectable } from "tsyringe";
import { Types } from "mongoose";

import IEventService, { EventListScope } from "./interface/IEventService";
import IEventRepository, { PopulatedEvent } from "../../repositories/event/interface/IEventRepository";
import { EventDocument, RawEventProps } from "../../interfaces/IEvent";
import { EVENT_STATUS } from "../../constants/eventStatus";
import { getEventEffectiveEnd, hasEventEnded, validateEventCreationInput } from "../../utils/eventValidation";

/** Converts a stored event into the shape the client renders. */
export const toEventView = (event: PopulatedEvent): RawEventProps => {
  const host = event.user_id;
  const ended = hasEventEnded(event);
  // An approved event whose end time has passed is completed, even if the
  // scheduler hasn't flipped the stored status yet.
  const status = event.eventStatus === EVENT_STATUS.APPROVED && ended ? EVENT_STATUS.COMPLETED : event.eventStatus;

  return {
    id: event._id.toString(),
    user_id: host?._id.toString(),
    userName: host?.name ?? "Event host",
    userImage: host?.profileImage,
    status,
    rejectionReason: event.rejectionReason,
    title: event.eventTitle,
    description: event.eventDescription,
    type: event.eventType,
    startDate: new Date(event.startDate).toISOString(),
    startTime: event.startTime,
    endingDate: new Date(event.endingDate).toISOString(),
    endingTime: event.endingTime ?? "",
    eventVisibility: event.eventVisibility,
    venueName: event.venueName,
    venueAddress: event.venueAddress,
    city: event.city,
    tickets: event.tickets,
    ageRestriction: event.ageRestriction,
    mainBanner: event.mainBanner,
    promotionalImage: event.promotionalImage,
    attendees: event.attendees,
    createdAt: event.createdAt ? new Date(event.createdAt).toISOString() : undefined,
    updatedAt: event.updatedAt ? new Date(event.updatedAt).toISOString() : undefined,
  };
};

const startOfToday = (now: Date): Date => new Date(now.getFullYear(), now.getMonth(), now.getDate());

@injectable()
class EventService implements IEventService {
  constructor(@inject("EventRepository") private readonly eventRepository: IEventRepository) {}

  /** New events always start as "pending" until an admin reviews them. */
  async createEvent(currentUserId: string, data: unknown): Promise<EventDocument> {
    const validated = validateEventCreationInput(data);
    return this.eventRepository.createEvent(currentUserId, validated);
  }

  /**
   * upcoming: approved, public events that have not ended yet (soonest first).
   * past:     approved/completed public events that have ended (most recent first).
   */
  async getEvents(scope: EventListScope, now = new Date()): Promise<RawEventProps[]> {
    const today = startOfToday(now);

    if (scope === "past") {
      const events = await this.eventRepository.find(
        {
          eventStatus: { $in: [EVENT_STATUS.APPROVED, EVENT_STATUS.COMPLETED] },
          eventVisibility: { $ne: "Private" },
          endingDate: { $lte: new Date(now.getTime() + 24 * 60 * 60 * 1000) },
        },
        { endingDate: -1 }
      );
      return events.filter((event) => hasEventEnded(event, now)).map(toEventView);
    }

    // endingDate is stored as a calendar day, so pre-filter by day in Mongo
    // and apply the exact end time in code.
    const events = await this.eventRepository.find(
      {
        eventStatus: EVENT_STATUS.APPROVED,
        eventVisibility: { $ne: "Private" },
        endingDate: { $gte: new Date(today.getTime() - 24 * 60 * 60 * 1000) },
      },
      { startDate: 1, startTime: 1 }
    );
    return events.filter((event) => !hasEventEnded(event, now)).map(toEventView);
  }

  /**
   * Approved events are visible to everyone; pending / rejected ones only to
   * their creator and admins.
   */
  async getEventForViewer(eventId: string, viewerId: string, viewerRole?: string): Promise<RawEventProps | null> {
    const event = await this.eventRepository.findById(eventId);
    if (!event) return null;

    const isOwner = event.user_id?._id.toString() === viewerId;
    const isPublished =
      event.eventStatus === EVENT_STATUS.APPROVED || event.eventStatus === EVENT_STATUS.COMPLETED;

    if (!isPublished && !isOwner && viewerRole !== "admin") return null;
    return toEventView(event);
  }

  async getPaidEvents(userId: string): Promise<RawEventProps[]> {
    const eventIds = await this.eventRepository.findPaidEventIds(userId);
    if (!eventIds.length) return [];
    const events = await this.eventRepository.find(
      { _id: { $in: eventIds.map((id) => new Types.ObjectId(id)) } },
      { startDate: -1 }
    );
    return events.map(toEventView);
  }

  async createdEvents(userId: string): Promise<RawEventProps[]> {
    const events = await this.eventRepository.find({ user_id: new Types.ObjectId(userId) }, { createdAt: -1 });
    return events.map(toEventView);
  }

  /** Flips approved events whose end time has passed to "completed". */
  async completeEndedEvents(now = new Date()): Promise<number> {
    const candidates = await this.eventRepository.find(
      { eventStatus: EVENT_STATUS.APPROVED, endingDate: { $lte: new Date(now.getTime() + 24 * 60 * 60 * 1000) } },
      { endingDate: 1 }
    );
    const ended = candidates.filter((event) => getEventEffectiveEnd(event).getTime() <= now.getTime());
    return this.eventRepository.markCompleted(ended.map((event) => event._id.toString()));
  }
}

export default EventService;
