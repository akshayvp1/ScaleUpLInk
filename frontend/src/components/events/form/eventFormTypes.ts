import { format } from "date-fns";
import type { UseFormReturn } from "react-hook-form";

export interface TicketFormValue {
  id: number;
  type: string;
  price: number;
  quantity: number;
}

export interface EventFormData {
  eventTitle: string;
  eventDescription: string;
  eventType: string;
  startDate: Date;
  startTime: string;
  endingDate: Date;
  endingTime: string;
  eventVisibility: "Public" | "Private";
  venueName: string;
  venueAddress: string;
  city: string;
  tickets: TicketFormValue[];
  ageRestriction: boolean;
  mainBanner: string;
  promotionalImage: string;
}

export type EventFormApi = UseFormReturn<EventFormData>;

export const EVENT_TYPES = ["Conference", "Concert", "Workshop", "Exhibition", "Meetup", "Party"] as const;
export const TICKET_TYPES = ["Regular", "VIP", "Gold"] as const;

export const newTicket = (id: number): TicketFormValue => ({ id, type: "Regular", price: 0, quantity: 0 });

export const eventFormDefaults = (): EventFormData => ({
  eventTitle: "",
  eventDescription: "",
  eventType: "",
  startDate: new Date(),
  startTime: "",
  endingDate: new Date(),
  endingTime: "",
  eventVisibility: "Public",
  venueName: "",
  venueAddress: "",
  city: "",
  tickets: [newTicket(1)],
  ageRestriction: false,
  mainBanner: "",
  promotionalImage: "",
});

/** Input classes for a field with a validation error. */
export const INVALID_CLASS = "border-destructive focus-visible:ring-destructive/40";

/** Safely reads a react-hook-form error message. */
export const getErrorMessage = (error: unknown): string | undefined => {
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    return typeof message === "string" ? message : undefined;
  }
  return undefined;
};

/** Midnight today, the earliest selectable start date. */
export const startOfToday = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
};

const sameCalendarDay = (a: Date, b: Date) => format(a, "yyyy-MM-dd") === format(b, "yyyy-MM-dd");

export const validateStartTime = (value: string, startDate?: Date) => {
  if (!value) return "Start time is required";
  if (!startDate) return true;
  const [hours, minutes] = value.split(":").map(Number);
  const startsAt = new Date(startDate);
  startsAt.setHours(hours || 0, minutes || 0, 0, 0);
  return startsAt.getTime() > Date.now() ? true : "Start time must be in the future";
};

export const validateEndingTime = (value: string, values: Pick<EventFormData, "startDate" | "startTime" | "endingDate">) => {
  const { startDate, startTime, endingDate } = values;
  if (!value || !startTime || !endingDate || !startDate) return true;
  if (sameCalendarDay(endingDate, startDate) && value <= startTime) {
    return "End time must be after start time on the same day";
  }
  return true;
};
