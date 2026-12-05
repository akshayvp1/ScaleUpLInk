import Stripe from "stripe";
import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";
import stripe from "../../config/stripe";
import { paymentStatus } from "../../constants/paymentStatus";
import { BookingsModel } from "../../models/bookingModel";
import { ITicket } from "../../interfaces/IBooking";
import { ISeat } from "../../interfaces/ISeat";
import { assertEventBookable } from "../../utils/eventValidation";
import { uniqueSeatLabels } from "../seat/seatLabels";
import { reconcilePendingPayments, resolveRetryIntent } from "./pendingPayments";
import { PaymentDeps, errorMessage } from "./stripeIntents";

export const buildTickets = (seats: ISeat[]): ITicket[] =>
  seats.map((seat) => ({
    seatLabel: seat.seatLabel,
    row: seat.row,
    number: seat.number,
    category: seat.category,
    price: seat.price,
    uniqueId: uuidv4(),
    uniqueQrCode: uuidv4(),
    status: "active",
  }));

/**
 * Refreshes the hold, prices the booking from the seats themselves (never
 * trusting a client-supplied amount), then creates the Stripe intent plus a
 * pending booking with one ticket per seat.
 */
export async function createSeatPaymentIntent(
  deps: PaymentDeps,
  eventId: string,
  userId: string,
  seatLabels: string[],
  isRetry = false,
  paymentIntentId?: string
): Promise<Stripe.PaymentIntent> {
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    throw new Error("Invalid event id");
  }
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user id");
  }

  const labels = uniqueSeatLabels(seatLabels);
  if (labels.length === 0) {
    throw new Error("At least one seat is required.");
  }

  const event = await deps.eventModel.findById(eventId);
  if (!event) throw new Error("Event not found.");
  assertEventBookable(event);

  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const extendResult = await deps.seatService.extendHold(eventId, labels, userId);
    if (!extendResult.success) {
      throw new Error(
        `Your hold on seat(s) ${extendResult.failedLabels.join(", ")} has expired. Please go back and reselect your seats.`
      );
    }

    const seats = await deps.seatService.getSeatsByLabels(eventId, labels);
    if (seats.length !== labels.length) {
      throw new Error("One or more selected seats could not be found.");
    }

    const tickets = buildTickets(seats);
    const amount = tickets.reduce((sum, t) => sum + t.price, 0);
    if (!Number.isFinite(amount) || amount < 0) {
      throw new Error("The selected seats have an invalid total price.");
    }
    if (amount === 0) {
      throw new Error("These seats are free. Confirm the booking without payment.");
    }

    const reusable = await reconcilePendingPayments(deps, session, eventId, userId, labels);
    if (reusable) return reusable;

    if (isRetry && paymentIntentId) {
      return await resolveRetryIntent(deps, session, eventId, userId, labels, paymentIntentId);
    }

    const newPaymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: "inr",
      metadata: {
        eventId,
        userId,
        seatLabels: labels.join(",").slice(0, 500),
      },
      payment_method_types: ["card"],
    });

    await BookingsModel.create(
      [{
        bookingId: uuidv4(),
        userId: new mongoose.Types.ObjectId(userId),
        eventId: new mongoose.Types.ObjectId(eventId),
        tickets,
        totalAmount: amount,
        stripeSessionId: newPaymentIntent.id,
        paymentStatus: paymentStatus.PENDING,
      }],
      { session }
    );

    await session.commitTransaction();
    return newPaymentIntent;
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    console.error("Error creating payment intent:", error);
    throw new Error(`Failed to create payment intent: ${errorMessage(error)}`);
  } finally {
    session.endSession();
  }
}
