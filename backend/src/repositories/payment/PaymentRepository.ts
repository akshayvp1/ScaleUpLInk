import { injectable } from "tsyringe";
import { ClientSession } from "mongoose";
import { IPaymentRepository } from "./interface/IPaymentRepository";
import { BookingsModel } from "../../models/bookingModel";
import { EventModel } from "../../models/eventModel";
import { StripeEventModel } from "../../models/stripeEventModel";
import { IBooking } from "../../interfaces/IBooking";
import { countAdmittedSeats, isDuplicateKeyError, withRepoError } from "./repositoryErrors";

const TERMINAL_STATUSES = ["paid", "refunded"];

@injectable()
class PaymentRepository implements IPaymentRepository {
  async ensureStripeEventIndex(): Promise<void> {
    try {
      await StripeEventModel.createIndexes();
      const indexes = await StripeEventModel.collection.indexes();
      const hasUniqueEventIdIndex = indexes.some((index) => {
        const key = index.key as Record<string, unknown>;
        return (
          index.unique === true &&
          Object.keys(key).length === 1 &&
          key.eventId === 1 &&
          !index.partialFilterExpression &&
          index.sparse !== true
        );
      });

      if (!hasUniqueEventIdIndex) {
        throw new Error("Stripe eventId unique index is missing");
      }
    } catch (error) {
      console.error("Failed to ensure Stripe eventId unique index:", error);
      throw new Error("Stripe event uniqueness protection is unavailable");
    }
  }

  /** Records a Stripe event id; returns false when it was already processed. */
  async claimStripeEvent(eventId: string, type: string, session?: ClientSession): Promise<boolean> {
    return withRepoError("Error recording Stripe event:", "Failed to record Stripe event", async () => {
      try {
        await StripeEventModel.create([{ eventId, type }], { session });
        return true;
      } catch (error: unknown) {
        if (isDuplicateKeyError(error)) return false;
        throw error;
      }
    });
  }

  async findPendingEvent(eventId: string): Promise<IBooking[]> {
    return withRepoError("Error finding pending payments for event:", "Failed to find pending payments", () =>
      BookingsModel.find({ eventId, paymentStatus: "pending" }).exec()
    );
  }

  async findPendingEventForUser(eventId: string, userId: string): Promise<IBooking[]> {
    return withRepoError("Error finding pending payments for user:", "Failed to find pending payments", () =>
      BookingsModel.find({ eventId, userId, paymentStatus: "pending" }).exec()
    );
  }

  async updatePayment(
    paymentIntentId: string,
    update: Partial<IBooking>,
    session?: ClientSession
  ): Promise<IBooking | null> {
    return withRepoError("Error updating payment:", "Failed to update payment", async () => {
      const options = session ? { session, new: true } : { new: true };
      const isCompletingPayment = update.paymentStatus === "paid";
      const isTerminalUpdate = isCompletingPayment || update.paymentStatus === "failed";

      // Terminal states are monotonic: a retried success must not increment
      // attendees twice or resurrect a refunded booking, and a failed event
      // must never downgrade a paid/refunded booking.
      const filter = isTerminalUpdate
        ? { stripeSessionId: paymentIntentId, paymentStatus: { $nin: TERMINAL_STATUSES } }
        : { stripeSessionId: paymentIntentId };

      const payment = await BookingsModel.findOneAndUpdate(filter, { $set: update }, options).exec();

      if (payment && isCompletingPayment) {
        await EventModel.findByIdAndUpdate(
          payment.eventId,
          { $inc: { attendees: countAdmittedSeats(payment) } },
          session ? { session } : undefined
        ).exec();
      } else if (!payment && isTerminalUpdate) {
        // Nothing matched because the booking was already in a terminal state
        // (not because it is missing) — return the current doc so callers do
        // not treat this idempotent no-op as "booking not found".
        return BookingsModel.findOne({ stripeSessionId: paymentIntentId }).exec();
      }

      return payment;
    });
  }

  async getPaymentByIntentId(paymentIntentId: string): Promise<IBooking | null> {
    return withRepoError("Error fetching payment by intent ID:", "Failed to fetch payment", () =>
      BookingsModel.findOne({ stripeSessionId: paymentIntentId }).exec()
    );
  }

  async findByBookingId(bookingId: string): Promise<IBooking | null> {
    return withRepoError("Error fetching booking by bookingId:", "Failed to fetch booking", () =>
      BookingsModel.findOne({ bookingId }).exec()
    );
  }

  async findTicketByQrCode(qrCode: string): Promise<IBooking | null> {
    return withRepoError("Error fetching ticket by QR code:", "Failed to fetch ticket", () =>
      BookingsModel.findOne({ "tickets.uniqueQrCode": qrCode }).exec()
    );
  }

  async markTicketUsed(bookingId: string, qrCode: string): Promise<IBooking | null> {
    return withRepoError("Error marking ticket used:", "Failed to mark ticket used", () =>
      BookingsModel.findOneAndUpdate(
        { bookingId, tickets: { $elemMatch: { uniqueQrCode: qrCode, status: "active" } } },
        { $set: { "tickets.$.status": "used" } },
        { new: true }
      ).exec()
    );
  }

  async findStalePayments(status: string, staleDate: Date): Promise<IBooking[]> {
    return withRepoError("Error finding stale payments:", "Failed to find stale payments", () =>
      BookingsModel.find({ paymentStatus: status, updatedAt: { $lte: staleDate } }).exec()
    );
  }
}

export default PaymentRepository;
