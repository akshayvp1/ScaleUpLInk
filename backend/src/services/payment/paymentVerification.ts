import mongoose from "mongoose";
import { paymentStatus } from "../../constants/paymentStatus";
import { IBooking } from "../../interfaces/IBooking";
import { sameSeatSet, uniqueSeatLabels } from "../seat/seatLabels";
import { finalizePaidBooking } from "./bookingFinalizer";
import { PaymentDeps, cancelPayment, errorMessage, isOpenIntent, retrievePaymentIntent } from "./stripeIntents";

const PENDING_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes
const PASSTHROUGH_ERRORS = new Set(["Payment not found", "Payment does not belong to you"]);

/** Syncs a pending booking with Stripe's view of its intent. */
async function syncPendingPayment(
  deps: PaymentDeps,
  payment: IBooking,
  paymentIntentId: string
): Promise<IBooking | null> {
  const { paymentRepository } = deps;
  const paymentIntent = await retrievePaymentIntent(paymentIntentId);
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    if (paymentIntent.status === "succeeded") {
      const updated = await paymentRepository.updatePayment(
        paymentIntentId,
        { paymentStatus: paymentStatus.PAID },
        session
      );
      if (!updated) throw new Error("Payment not found after update");
      await session.commitTransaction();
      await finalizePaidBooking(deps, updated);
      return updated;
    }
    if (
      paymentIntent.status === "canceled" ||
      paymentIntent.last_payment_error ||
      ["requires_payment_method", "requires_confirmation"].includes(paymentIntent.status)
    ) {
      const updated = await paymentRepository.updatePayment(
        paymentIntentId,
        { paymentStatus: paymentStatus.FAILED },
        session
      );
      if (!updated) throw new Error("Payment not found after update");
      await session.commitTransaction();
      return updated;
    }
    await session.commitTransaction();
    return paymentIntent.status === "requires_action" ? payment : null;
  } catch (error) {
    await session.abortTransaction();
    throw new Error(`Failed to update payment: ${errorMessage(error)}`);
  } finally {
    session.endSession();
  }
}

export async function verifyPayment(
  deps: PaymentDeps,
  paymentIntentId: string,
  userId: string
): Promise<IBooking> {
  try {
    const payment = await deps.paymentRepository.getPaymentByIntentId(paymentIntentId);
    if (!payment) throw new Error("Payment not found");
    if (payment.userId.toString() !== userId) throw new Error("Payment does not belong to you");

    if (payment.paymentStatus === paymentStatus.PENDING) {
      const synced = await syncPendingPayment(deps, payment, paymentIntentId);
      if (synced) return synced;
    }

    if (payment.paymentStatus === paymentStatus.PAID) {
      await finalizePaidBooking(deps, payment);
    }

    return payment;
  } catch (error) {
    console.error("Error verifying payment:", error);
    if (error instanceof Error && PASSTHROUGH_ERRORS.has(error.message)) throw error;
    throw new Error(`Failed to verify payment: ${errorMessage(error)}`);
  }
}

export async function confirmBookingSeats(
  { paymentRepository, seatService }: PaymentDeps,
  eventId: string,
  seatLabels: string[],
  userId: string,
  bookingId: string
): Promise<IBooking> {
  const booking = await paymentRepository.findByBookingId(bookingId);

  if (!booking) throw new Error("Booking not found.");
  if (booking.userId.toString() !== userId) throw new Error("This booking does not belong to you.");
  if (booking.eventId.toString() !== eventId) throw new Error("Booking does not match this event.");
  if (booking.paymentStatus !== paymentStatus.PAID) {
    throw new Error("Payment has not been confirmed for this booking.");
  }

  const labels = uniqueSeatLabels(seatLabels);
  const bookingLabels = (booking.tickets ?? []).map((ticket) => ticket.seatLabel);

  // The booking already records exactly which seats were paid for. Refuse
  // any other selection so a paid booking cannot be used to claim seats it
  // never paid for.
  if (!sameSeatSet(bookingLabels, labels)) {
    throw new Error("Seat selection does not match this booking.");
  }

  await seatService.confirmSeatsBooked(
    eventId,
    labels,
    userId,
    (booking._id as mongoose.Types.ObjectId).toString()
  );

  return booking;
}

/** Cancels intents and fails bookings that stayed pending past the timeout. */
export async function failStalePayments({ paymentRepository }: PaymentDeps): Promise<void> {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const staleDate = new Date(Date.now() - PENDING_TIMEOUT_MS);
    const stalePayments = await paymentRepository.findStalePayments(paymentStatus.PENDING, staleDate);

    for (const payment of stalePayments) {
      try {
        const paymentIntent = await retrievePaymentIntent(payment.stripeSessionId);
        if (isOpenIntent(paymentIntent)) {
          await cancelPayment(paymentRepository, payment.stripeSessionId);
        }

        await paymentRepository.updatePayment(
          payment.stripeSessionId,
          { paymentStatus: paymentStatus.FAILED },
          session
        );
      } catch (error) {
        console.error("Error handling stale payment:", error);
      }
    }

    await session.commitTransaction();
  } catch (error) {
    await session.abortTransaction();
    console.error("Error in handleStateTransactions:", error);
    throw new Error(`Failed to handle stale transactions: ${errorMessage(error)}`);
  } finally {
    session.endSession();
  }
}
