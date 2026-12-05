import { EventDocument } from "../../interfaces/IEvent";
import { EVENT_STATUS } from "../../constants/eventStatus";
import { getEventEndDateTime, getEventStartDateTime } from "./eventDateTime";
import { fail } from "./eventInputParsers";

export interface BookabilityCheck {
  bookable: boolean;
  reason?: string;
}

type BookableEvent = Pick<EventDocument, "eventStatus" | "startDate" | "startTime"> & {
  endingDate?: Date;
  endingTime?: string;
};

/** Tickets can only be booked for approved events that haven't started yet. */
export const checkEventBookable = (event: BookableEvent, now = new Date()): BookabilityCheck => {
  if (event.eventStatus === EVENT_STATUS.PENDING) {
    return { bookable: false, reason: "This event is not available for booking yet." };
  }
  if (event.eventStatus === EVENT_STATUS.CANCELLED || event.eventStatus === EVENT_STATUS.REJECTED) {
    return { bookable: false, reason: "This event is not available." };
  }
  if (event.eventStatus === EVENT_STATUS.COMPLETED) {
    return { bookable: false, reason: "This event has already ended." };
  }

  const start = getEventStartDateTime(event);
  if (!start) {
    return { bookable: false, reason: "This event has an invalid start date." };
  }
  if (start.getTime() <= now.getTime()) {
    return { bookable: false, reason: "This event has already started." };
  }

  const end = getEventEndDateTime({
    endingDate: event.endingDate ?? event.startDate,
    endingTime: event.endingTime,
  });
  if (end && end.getTime() <= now.getTime()) {
    return { bookable: false, reason: "This event has already ended." };
  }

  return { bookable: true };
};

export const assertEventBookable = (event: BookableEvent, now = new Date()): void => {
  const result = checkEventBookable(event, now);
  if (!result.bookable) fail(result.reason ?? "This event is not available for booking.");
};
