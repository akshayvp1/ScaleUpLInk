import { ISeat } from "../../interfaces/ISeat";
import { EventDocument } from "../../interfaces/IEvent";
import { getEventStartDateTime } from "../../utils/eventValidation";

export const MAX_SEATS_PER_EVENT = 5000;

/** Only the organiser (or an admin) may create a seat map, and only before the event starts. */
export const assertCanCreateSeatMap = (
  event: EventDocument,
  requester?: { id: string; role?: string }
): void => {
  if (requester && requester.role !== "admin" && event.user_id.toString() !== requester.id) {
    throw new Error("You can only create a seat map for your own event");
  }
  if (event.eventStatus === "cancelled" || event.eventStatus === "completed") {
    throw new Error("This event is no longer accepting a seat map");
  }
  const start = getEventStartDateTime(event);
  if (start && start.getTime() <= Date.now()) {
    throw new Error("This event has already started");
  }
};

export interface SeatRowInput {
  row: string;
  count: number;
  category: string;
  price: number;
}

/**
 * Validates the organiser's row definitions and expands them into one
 * available seat per position (e.g. row "A" with count 3 -> A1, A2, A3).
 */
export const buildSeatsFromRows = (eventId: string, rows: SeatRowInput[]): Partial<ISeat>[] => {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error("At least one seat row is required");
  }

  const seatsToInsert: Partial<ISeat>[] = [];
  const seenRows = new Set<string>();

  for (const raw of rows) {
    const row = typeof raw?.row === "string" ? raw.row.trim().toUpperCase() : "";
    const category = typeof raw?.category === "string" ? raw.category.trim() : "";
    const count = Number(raw?.count);
    const price = Number(raw?.price);

    if (!row) throw new Error("Every seat row needs a row label");
    if (row.length > 10) throw new Error(`Row label "${row}" is too long`);
    if (seenRows.has(row)) throw new Error(`Row "${row}" was added twice`);
    seenRows.add(row);

    if (!category) throw new Error(`Row "${row}" needs a ticket category`);
    if (!Number.isInteger(count) || count < 1) {
      throw new Error(`Row "${row}" needs a whole number of seats of at least 1`);
    }
    if (!Number.isFinite(price) || price < 0) {
      throw new Error(`Row "${row}" has an invalid price`);
    }

    for (let n = 1; n <= count; n++) {
      seatsToInsert.push({
        eventId: eventId as unknown as ISeat["eventId"],
        seatLabel: `${row}${n}`,
        row,
        number: n,
        category,
        price,
        status: "available",
      });
    }
  }

  if (seatsToInsert.length > MAX_SEATS_PER_EVENT) {
    throw new Error(`An event cannot have more than ${MAX_SEATS_PER_EVENT} seats`);
  }

  return seatsToInsert;
};
