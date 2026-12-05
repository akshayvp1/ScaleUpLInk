import { describe, expect, it } from "vitest";
import { checkEventBookable, getEventEffectiveEnd, hasEventEnded } from "../../src/utils/eventValidation";
import { EVENT_STATUS } from "../../src/constants/eventStatus";

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d);

describe("event lifecycle helpers", () => {
  it("uses the end time when provided", () => {
    const end = getEventEffectiveEnd({ startDate: day(2026, 1, 10), endingDate: day(2026, 1, 10), endingTime: "18:30" });
    expect(end).toEqual(new Date(2026, 0, 10, 18, 30));
  });

  it("falls back to the end of the ending day", () => {
    const end = getEventEffectiveEnd({ startDate: day(2026, 1, 10), endingDate: day(2026, 1, 11) });
    expect(end).toEqual(new Date(2026, 0, 11, 23, 59, 59, 999));
  });

  it("treats an event as ended only after its end time", () => {
    const event = { startDate: day(2026, 1, 10), endingDate: day(2026, 1, 10), endingTime: "18:00" };
    expect(hasEventEnded(event, new Date(2026, 0, 10, 17, 59))).toBe(false);
    expect(hasEventEnded(event, new Date(2026, 0, 10, 18, 0))).toBe(true);
  });

  it("does not allow booking rejected events", () => {
    const result = checkEventBookable(
      { eventStatus: EVENT_STATUS.REJECTED, startDate: day(2030, 1, 1), startTime: "10:00" },
      new Date(2026, 0, 1)
    );
    expect(result.bookable).toBe(false);
  });
});
