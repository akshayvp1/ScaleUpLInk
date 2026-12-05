import eventService, { type EventStatus, type RawEventProps } from "../../../services/event/eventService";

export type EventType = "Conference" | "Concert" | "Workshop" | "Exhibition" | "Meetup" | "Party";

export interface EventProps {
  id?: string;
  user_id?: string;
  status?: EventStatus;
  rejectionReason?: string;
  eventTitle: string;
  userName: string;
  userImage: string;
  eventDescription: string;
  eventType: EventType;
  startDate: Date;
  startTime: string;
  endingDate: Date;
  endingTime?: string;
  eventVisibility: "Public" | "Private";
  venueName: string;
  venueAddress?: string;
  city: string;
  tickets: Array<{ type: string; price: number; quantity: number }>;
  ageRestriction: boolean;
  mainBanner: string;
  promotionalImage?: string;
  createdAt?: string;
  updatedAt?: string;
  attendees: number;
}

/** Maps the API shape to what the cards and the details modal render. */
export const toEventProps = (event: RawEventProps): EventProps => ({
  id: event.id,
  user_id: event.user_id,
  status: event.status,
  rejectionReason: event.rejectionReason,
  userName: event.userName || "Event host",
  userImage: event.userImage || "",
  eventTitle: event.title || "Untitled event",
  eventDescription: event.description || "",
  eventType: event.type as EventType,
  startDate: new Date(event.startDate),
  startTime: event.startTime || "",
  endingDate: new Date(event.endingDate),
  endingTime: event.endingTime || "",
  eventVisibility: event.eventVisibility || "Public",
  venueName: event.venueName || "TBA",
  venueAddress: event.venueAddress,
  city: event.city || "",
  tickets: event.tickets || [],
  ageRestriction: Boolean(event.ageRestriction),
  mainBanner: event.mainBanner || "",
  promotionalImage: event.promotionalImage,
  attendees: event.attendees || 0,
  createdAt: event.createdAt,
  updatedAt: event.updatedAt,
});

export type EventTab = "upcoming" | "tickets" | "hosting" | "past";

export const EVENT_TABS: Array<{ value: EventTab; label: string; empty: string }> = [
  { value: "upcoming", label: "Upcoming", empty: "No upcoming events right now. Check back soon or host your own." },
  { value: "tickets", label: "My tickets", empty: "You haven't booked any events yet." },
  { value: "hosting", label: "Hosting", empty: "You haven't created any events yet." },
  { value: "past", label: "Past", empty: "No past events to show." },
];

export const EVENT_LOADERS: Record<EventTab, () => Promise<RawEventProps[]>> = {
  upcoming: () => eventService.getEvents("upcoming"),
  tickets: () => eventService.getPaidEvents(),
  hosting: () => eventService.getCreatedByUserEvents(),
  past: () => eventService.getEvents("past"),
};
