/** Date/time helpers for events. Times are "HH:mm" strings combined with a date in local time. */

export const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const parseEventDateTime = (dateValue: unknown, timeValue: unknown): Date | null => {
  if (typeof timeValue !== "string" || !TIME_PATTERN.test(timeValue.trim())) {
    return null;
  }

  const base = dateValue instanceof Date ? new Date(dateValue) : new Date(String(dateValue));
  if (Number.isNaN(base.getTime())) return null;

  const [hours, minutes] = timeValue.trim().split(":").map(Number);
  return new Date(base.getFullYear(), base.getMonth(), base.getDate(), hours, minutes, 0, 0);
};

export const getEventStartDateTime = (event: {
  startDate: Date | string;
  startTime: string;
}): Date | null => parseEventDateTime(event.startDate, event.startTime);

export const getEventEndDateTime = (event: {
  endingDate: Date | string;
  endingTime?: string;
}): Date | null => {
  if (!event.endingTime) return null;
  return parseEventDateTime(event.endingDate, event.endingTime);
};

/**
 * The moment an event is over: its end date + end time, or the end of the
 * ending day when no end time was given.
 */
export const getEventEffectiveEnd = (event: {
  endingDate?: Date | string;
  endingTime?: string;
  startDate: Date | string;
}): Date => {
  const endingDate = event.endingDate ?? event.startDate;
  const precise = event.endingTime ? parseEventDateTime(endingDate, event.endingTime) : null;
  if (precise) return precise;

  const day = new Date(endingDate instanceof Date ? endingDate : String(endingDate));
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 23, 59, 59, 999);
};

export const hasEventEnded = (
  event: { endingDate?: Date | string; endingTime?: string; startDate: Date | string },
  now = new Date()
): boolean => getEventEffectiveEnd(event).getTime() <= now.getTime();
