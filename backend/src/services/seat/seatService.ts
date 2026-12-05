import { injectable, inject } from "tsyringe";
import { Model, Types } from "mongoose";
import { ISeatRepository } from "../../repositories/seat/ISeatRepository";
import { ISeat } from "../../interfaces/ISeat";
import { ISeatService, HoldResult, ExtendHoldResult } from "./ISeatService";
import { EventDocument } from "../../interfaces/IEvent";
import { assertEventBookable } from "../../utils/eventValidation";
import { uniqueSeatLabels } from "./seatLabels";
import { SeatRowInput, assertCanCreateSeatMap, buildSeatsFromRows } from "./seatMapBuilder";

const HOLD_DURATION_MS = 5 * 60 * 1000; // 5 minutes
const MAX_SEATS_PER_HOLD = 8;

@injectable()
class SeatService implements ISeatService {
  constructor(
    @inject("SeatRepository") private seatRepository: ISeatRepository,
    @inject("EventModel") private eventModel: Model<EventDocument>
  ) {}

  private async getEventOrThrow(eventId: string): Promise<EventDocument> {
    if (!Types.ObjectId.isValid(eventId)) {
      throw new Error("Invalid event id");
    }

    const event = await this.eventModel.findById(eventId);
    if (!event) throw new Error("Event not found");
    return event;
  }

  /**
   * Shared guard for holdSeats/extendHold. Returns null when no usable labels
   * were given, otherwise the labels plus a fresh hold expiry.
   */
  private async prepareHold(
    eventId: string,
    seatLabels: string[],
    userId: string
  ): Promise<{ labels: string[]; holdExpiresAt: Date } | null> {
    const labels = uniqueSeatLabels(seatLabels);
    if (labels.length === 0) return null;
    if (labels.length > MAX_SEATS_PER_HOLD) {
      throw new Error(`You can hold at most ${MAX_SEATS_PER_HOLD} seats at a time.`);
    }
    if (!Types.ObjectId.isValid(userId)) {
      throw new Error("Invalid user id");
    }

    const event = await this.getEventOrThrow(eventId);
    assertEventBookable(event);

    return { labels, holdExpiresAt: new Date(Date.now() + HOLD_DURATION_MS) };
  }

  async getSeatsForEvent(eventId: string): Promise<ISeat[]> {
    if (!Types.ObjectId.isValid(eventId)) {
      throw new Error("Invalid event id");
    }

    const seats = await this.seatRepository.findByEventId(eventId);
    const now = Date.now();

    // Expired holds are logically available even before the cleanup job runs.
    // Presenting them as available avoids showing phantom "held" seats and
    // matches what the atomic claim query will actually allow.
    return seats.map((seat) => {
      if (seat.status === "held" && seat.holdExpiresAt && new Date(seat.holdExpiresAt).getTime() <= now) {
        const raw = seat.toObject ? seat.toObject() : seat;
        return { ...raw, status: "available", heldBy: null, holdExpiresAt: null } as ISeat;
      }
      return seat;
    });
  }

  async generateSeatsForEvent(
    eventId: string,
    rows: SeatRowInput[],
    requester?: { id: string; role?: string }
  ): Promise<ISeat[]> {
    const event = await this.getEventOrThrow(eventId);
    assertCanCreateSeatMap(event, requester);

    if (!Array.isArray(rows) || rows.length === 0) {
      throw new Error("At least one seat row is required");
    }

    const existingCount = await this.seatRepository.countByEvent(eventId);
    if (existingCount > 0) {
      throw new Error(
        "A seat map already exists for this event. Delete or update it instead of generating a new one."
      );
    }

    return this.seatRepository.insertMany(buildSeatsFromRows(eventId, rows));
  }

  // Holds each requested seat with one atomic update per seat. If any seat
  // fails (already taken), rolls back every seat this call just claimed so
  // the user isn't left holding a partial, confusing selection.
  async holdSeats(eventId: string, seatLabels: string[], userId: string): Promise<HoldResult> {
    const hold = await this.prepareHold(eventId, seatLabels, userId);
    if (!hold) return { success: false, seats: [], failedLabels: [] };
    const { labels, holdExpiresAt } = hold;

    const results = await Promise.all(
      labels.map((seatLabel) =>
        this.seatRepository.atomicHold(eventId, seatLabel, userId, holdExpiresAt)
      )
    );

    const failedLabels = labels.filter((_, i) => !results[i]);

    if (failedLabels.length > 0) {
      const succeededLabels = labels.filter((label) => !failedLabels.includes(label));
      if (succeededLabels.length > 0) {
        await this.seatRepository.atomicRelease(eventId, succeededLabels, userId);
      }
      return { success: false, seats: [], failedLabels };
    }

    return { success: true, seats: results as ISeat[], failedLabels: [] };
  }

  // Refreshes the hold expiry for seats the user already holds (used when
  // they reach the actual payment step, so the 5-minute window restarts).
  // Any seat that isn't currently held by this exact user counts as failed
  // — e.g. their hold already expired and was reclaimed by someone else.
  async extendHold(eventId: string, seatLabels: string[], userId: string): Promise<ExtendHoldResult> {
    const hold = await this.prepareHold(eventId, seatLabels, userId);
    if (!hold) return { success: false, failedLabels: [] };
    const { labels, holdExpiresAt } = hold;

    const results = await Promise.all(
      labels.map((seatLabel) =>
        this.seatRepository.atomicExtendHold(eventId, seatLabel, userId, holdExpiresAt)
      )
    );

    const failedLabels = labels.filter((_, i) => !results[i]);

    return { success: failedLabels.length === 0, failedLabels };
  }

  async releaseSeats(eventId: string, seatLabels: string[], userId: string): Promise<void> {
    if (!Types.ObjectId.isValid(eventId) || !Types.ObjectId.isValid(userId)) {
      return;
    }
    const labels = uniqueSeatLabels(seatLabels);
    if (labels.length === 0) return;
    await this.seatRepository.atomicRelease(eventId, labels, userId);
  }

  async getSeatsByLabels(eventId: string, seatLabels: string[]): Promise<ISeat[]> {
    return this.seatRepository.findByEventAndLabels(eventId, seatLabels);
  }

  async confirmSeatsBooked(
    eventId: string,
    seatLabels: string[],
    userId: string,
    bookingId: string
  ): Promise<void> {
    if (!Types.ObjectId.isValid(eventId) || !Types.ObjectId.isValid(bookingId)) {
      throw new Error("Invalid event or booking id");
    }

    const labels = uniqueSeatLabels(seatLabels);
    if (labels.length === 0) {
      throw new Error("At least one seat is required");
    }

    const modifiedCount = await this.seatRepository.atomicConfirmBooked(eventId, labels, userId, bookingId);
    if (modifiedCount === labels.length) return;

    // The webhook and the frontend can both confirm the same booking. Treat
    // that as success when the seats are already booked against this exact
    // booking id; only a genuinely lost hold is an error. A lost hold (expired
    // or reclaimed mid-payment) must make the caller trigger a refund.
    const alreadyBooked = await this.seatRepository.countBookedByBooking(eventId, labels, bookingId);
    if (alreadyBooked !== labels.length) {
      throw new Error(
        "One or more seat holds expired before payment could be confirmed. Refund required."
      );
    }
  }

  async releaseExpiredHolds(): Promise<number> {
    return this.seatRepository.releaseAllExpiredHolds();
  }
}

export default SeatService;
