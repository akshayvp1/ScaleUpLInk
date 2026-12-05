import Stripe from "stripe";
import { ClientSession } from "mongoose";
import { paymentStatus } from "../../constants/paymentStatus";
import { sameSeatSet } from "../seat/seatLabels";
import { finalizePaidBooking } from "./bookingFinalizer";
import { PaymentDeps, cancelPayment, isOpenIntent, retrievePaymentIntent } from "./stripeIntents";

/** Raised when an earlier intent for other seats already charged the buyer. Must reach the caller. */
class SeatSelectionConflictError extends Error {}

/**
 * Looks at the user's pending bookings for this event before a new intent is
 * created. Returns an intent to hand back to the client (already paid, or an
 * open intent for the same seats) or null when a new intent is needed. Stale
 * or mismatched pending bookings are cancelled / marked failed on the way.
 * Commits `session` whenever it returns an intent.
 */
export async function reconcilePendingPayments(
  deps: PaymentDeps,
  session: ClientSession,
  eventId: string,
  userId: string,
  labels: string[]
): Promise<Stripe.PaymentIntent | null> {
  const { paymentRepository } = deps;
  const existingPayments = await paymentRepository.findPendingEventForUser(eventId, userId);

  for (const payment of existingPayments) {
    try {
      const existingIntent = await retrievePaymentIntent(payment.stripeSessionId);
      const existingLabels = (payment.tickets ?? []).map((t) => t.seatLabel);
      const sameSelection = sameSeatSet(existingLabels, labels);

      if (existingIntent.status === "succeeded") {
        // The charge already went through (e.g. the webhook is delayed).
        // Finalize that booking instead of creating a second intent.
        const paid = await paymentRepository.updatePayment(
          payment.stripeSessionId,
          { paymentStatus: paymentStatus.PAID },
          session
        );

        await session.commitTransaction();

        if (paid) await finalizePaidBooking(deps, paid);

        if (sameSelection) return existingIntent;

        throw new SeatSelectionConflictError(
          "A payment for a different seat selection has already succeeded. Open your booked events to view those tickets."
        );
      }

      if (isOpenIntent(existingIntent)) {
        if (sameSelection) {
          await session.commitTransaction();
          return existingIntent;
        }
        await cancelPayment(paymentRepository, payment.stripeSessionId);
      } else {
        await paymentRepository.updatePayment(payment.stripeSessionId, {
          paymentStatus: paymentStatus.FAILED,
        });
      }
    } catch (error) {
      if (error instanceof SeatSelectionConflictError) throw error;
      console.error("Error processing existing payment:", error);
      await paymentRepository.updatePayment(payment.stripeSessionId, {
        paymentStatus: paymentStatus.FAILED,
      });
    }
  }

  return null;
}

/**
 * Resumes a specific intent the client is retrying. It must belong to this
 * user/event and still be usable for the same seats; commits `session` when
 * it returns.
 */
export async function resolveRetryIntent(
  { paymentRepository }: PaymentDeps,
  session: ClientSession,
  eventId: string,
  userId: string,
  labels: string[],
  paymentIntentId: string
): Promise<Stripe.PaymentIntent> {
  const existingPayment = await paymentRepository.getPaymentByIntentId(paymentIntentId);

  if (
    !existingPayment ||
    existingPayment.userId.toString() !== userId ||
    existingPayment.eventId.toString() !== eventId
  ) {
    throw new Error("Payment intent does not belong to this booking.");
  }

  try {
    const existingIntent = await retrievePaymentIntent(paymentIntentId);
    if (existingIntent.status === "succeeded" && existingPayment.paymentStatus === paymentStatus.PAID) {
      await session.commitTransaction();
      return existingIntent;
    }
    if (
      isOpenIntent(existingIntent) &&
      sameSeatSet((existingPayment.tickets ?? []).map((t) => t.seatLabel), labels)
    ) {
      await session.commitTransaction();
      return existingIntent;
    }
    throw new Error("Payment intent is not in a retryable state");
  } catch (error) {
    console.error("Error retrying payment intent:", error);
    throw error;
  }
}
