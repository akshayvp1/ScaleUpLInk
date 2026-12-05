import { format } from "date-fns";
import type { Seat } from "../../../services/seat/seatServics";

export interface EventModalEvent {
  id?: string;
  user_id?: string;
  status?: "pending" | "approve" | "rejected" | "cancelled" | "completed";
  rejectionReason?: string;
  eventTitle: string;
  userName: string;
  userImage: string;
  eventDescription: string;
  eventType: "Conference" | "Concert" | "Workshop" | "Exhibition" | "Meetup" | "Party";
  startDate: Date;
  startTime: string;
  endingDate: Date;
  endingTime?: string;
  eventVisibility: "Public" | "Private";
  venueName: string;
  venueAddress?: string;
  city: string;
  ageRestriction: boolean;
  mainBanner: string;
  promotionalImage?: string;
  createdAt?: string;
  updatedAt?: string;
  organizer?: string;
  capacity?: number;
  attendees?: number;
  seatRows?: string[]; // display order of rows, e.g. ["A","B","C","D","E","F"]
}

/** End of the event: ending date + ending time when given, otherwise end of that day. */
export const getEventEnd = (event: EventModalEvent): Date => {
  const end = new Date(event.endingDate ?? event.startDate);
  const match = /^(\d{1,2}):(\d{2})/.exec(event.endingTime ?? "");
  if (match) end.setHours(Number(match[1]), Number(match[2]), 0, 0);
  else end.setHours(23, 59, 59, 999);
  return end;
};

/** Explains why tickets can't be booked, or null when booking is open. */
export const getBookingBlockedReason = (event: EventModalEvent): string | null => {
  switch (event.status) {
    case "pending":
      return "This event is waiting for admin approval. Tickets open once it is approved.";
    case "rejected":
      return "This event was not approved, so tickets are not available.";
    case "cancelled":
      return "This event has been cancelled.";
    case "completed":
      return "This event has already ended.";
    default:
      return getEventEnd(event).getTime() < Date.now() ? "This event has already ended." : null;
  }
};

/** "Mar 05, 2026 · 6:30 PM", or null for a missing/invalid timestamp. */
export const formatMetaDate = (value?: string) => {
  if (!value) return null;
  const parsed = new Date(value);
  return isNaN(parsed.getTime()) ? null : format(parsed, "MMM dd, yyyy · h:mm a");
};

export const eventShareLink = (event: EventModalEvent) =>
  event.id ? `${window.location.origin}/events?eventId=${encodeURIComponent(event.id)}` : window.location.href;

export const mapsSearchUrl = (event: EventModalEvent) => {
  const query = event.venueAddress
    ? `${event.venueName}, ${event.venueAddress}, ${event.city}`
    : `${event.venueName}, ${event.city}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
};

/** Seat-derived figures shown in the details tab. */
export const seatStats = (event: EventModalEvent, seats: Seat[]) => {
  const remaining = seats.filter((s) => s.status !== "booked").length;
  return {
    capacityLabel: event.capacity || remaining || "Unlimited",
    lowestPrice: seats.length > 0 ? Math.min(...seats.map((s) => s.price)) : 0,
    isFree: seats.length > 0 && seats.every((s) => s.price === 0),
  };
};

/** Row order for the seat map. An empty `seatRows` falls back to rows found in the seats. */
export const resolveSeatRows = (event: EventModalEvent, seats: Seat[]) =>
  event.seatRows && event.seatRows.length > 0
    ? event.seatRows
    : Array.from(new Set(seats.map((s) => s.row))).sort();
