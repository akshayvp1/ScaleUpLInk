import { ICreateEventDTO } from "../interfaces/IEvent";
import { parseEventDateTime, TIME_PATTERN } from "./event/eventDateTime";
import {
  fail,
  normalizeTickets,
  toOptionalString,
  toTrimmedString,
} from "./event/eventInputParsers";

export {
  parseEventDateTime,
  getEventStartDateTime,
  getEventEndDateTime,
  getEventEffectiveEnd,
  hasEventEnded,
} from "./event/eventDateTime";
export { checkEventBookable, assertEventBookable } from "./event/eventBookability";
export type { BookabilityCheck } from "./event/eventBookability";

const EVENT_TYPES = ["Conference", "Concert", "Workshop", "Exhibition", "Meetup", "Party"] as const;
const VISIBILITIES = ["Public", "Private"] as const;
const MAX_EVENT_DURATION_MS = 60 * 24 * 60 * 60 * 1000;

/** Validates start/end date+time and returns the parsed dates. */
const parseSchedule = (data: Partial<ICreateEventDTO>, now: Date) => {
  const startTime = data.startTime;
  if (typeof startTime !== "string" || !TIME_PATTERN.test(startTime)) {
    fail("Start time must be in HH:mm format");
  }
  const endingTime = data.endingTime;
  if (endingTime !== undefined && (typeof endingTime !== "string" || !TIME_PATTERN.test(endingTime))) {
    fail("End time must be in HH:mm format");
  }

  const startDate = new Date(data.startDate as unknown as string);
  const endingDate = new Date(data.endingDate as unknown as string);
  if (Number.isNaN(startDate.getTime())) fail("Start date is invalid");
  if (Number.isNaN(endingDate.getTime())) fail("End date is invalid");

  const start = parseEventDateTime(startDate, startTime);
  const end = endingTime ? parseEventDateTime(endingDate, endingTime) : null;

  if (!start) fail("Start date and time are invalid");
  if (start.getTime() <= now.getTime()) fail("The event must start in the future");
  if (end && end.getTime() <= start.getTime()) fail("The event end must be after its start");
  if (end && end.getTime() - start.getTime() > MAX_EVENT_DURATION_MS) {
    fail("An event cannot run for more than 60 days");
  }

  return { startDate, startTime, endingDate, endingTime };
};

/**
 * Validates event creation input on the server. The frontend also validates,
 * but the API must never trust client-side checks.
 */
export const validateEventCreationInput = (input: unknown, now = new Date()): ICreateEventDTO => {
  const data = (input ?? {}) as Partial<ICreateEventDTO>;

  const eventTitle = toTrimmedString(data.eventTitle, "Event title", 120);
  const eventDescription = toTrimmedString(data.eventDescription, "Event description", 5000);

  const eventType = data.eventType;
  if (!eventType || !EVENT_TYPES.includes(eventType)) {
    fail("Please choose a valid event type");
  }

  const eventVisibility = data.eventVisibility ?? "Public";
  if (!VISIBILITIES.includes(eventVisibility)) {
    fail("Please choose a valid event visibility");
  }

  const venueName = toTrimmedString(data.venueName, "Venue name", 200);
  const venueAddress = toOptionalString(data.venueAddress, 300);
  const city = toTrimmedString(data.city, "City", 100);
  const mainBanner = toTrimmedString(data.mainBanner, "Main banner", 8_000_000);
  const promotionalImage = toOptionalString(data.promotionalImage);

  const schedule = parseSchedule(data, now);

  const tickets = normalizeTickets(data.tickets);
  if (typeof data.ageRestriction !== "boolean") {
    fail("Age restriction must be true or false");
  }

  return {
    eventTitle,
    eventDescription,
    eventType,
    ...schedule,
    eventVisibility,
    venueName,
    venueAddress,
    city,
    tickets,
    ageRestriction: data.ageRestriction,
    mainBanner,
    promotionalImage,
  };
};
