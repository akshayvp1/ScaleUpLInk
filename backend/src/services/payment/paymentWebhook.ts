import Stripe from "stripe";
import mongoose from "mongoose";
import { paymentStatus } from "../../constants/paymentStatus";
import { IBooking } from "../../interfaces/IBooking";
import { finalizePaidBooking, releaseFailedBooking } from "./bookingFinalizer";
import { PaymentDeps, errorMessage } from "./stripeIntents";

const SUPPORTED_EVENT_TYPES = new Set([
  "payment_intent.succeeded",
  "payment_intent.payment_failed",
  "payment_intent.canceled",
]);

/**
 * Applies a verified Stripe event to its booking exactly once (the event id
 * is claimed inside the same transaction), then confirms or releases seats.
 */
export async function handlePaymentWebhookEvent(deps: PaymentDeps, event: Stripe.Event): Promise<void> {
  const { paymentRepository } = deps;

  if (!SUPPORTED_EVENT_TYPES.has(event.type)) {
    console.log(`Unhandled event type ${event.type}`);
    return;
  }

  try {
    await paymentRepository.ensureStripeEventIndex();
  } catch (error) {
    console.error("Stripe webhook rejected because event uniqueness protection is unavailable:", error);
    throw new Error("Stripe event uniqueness protection is unavailable");
  }

  const session = await mongoose.startSession();
  session.startTransaction();
  let paidBooking: IBooking | null = null;
  let failedBooking: IBooking | null = null;
  try {
    const claimed = await paymentRepository.claimStripeEvent(event.id, event.type, session);
    if (!claimed) {
      try {
        if (session.inTransaction()) await session.abortTransaction();
      } catch (abortError) {
        console.error("Failed to abort duplicate Stripe event transaction:", abortError);
      }
      console.log(`Duplicate Stripe event ignored: ${event.id}`);
      return;
    }

    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    const succeeded = event.type === "payment_intent.succeeded";
    const payment = await paymentRepository.updatePayment(
      paymentIntent.id,
      { paymentStatus: succeeded ? paymentStatus.PAID : paymentStatus.FAILED },
      session
    );
    if (!payment) throw new Error("Payment not found");
    if (succeeded) paidBooking = payment;
    else failedBooking = payment;

    await session.commitTransaction();
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    console.error("Webhook handling error:", error);
    throw new Error(`Failed to handle webhook: ${errorMessage(error)}`);
  } finally {
    session.endSession();
  }

  if (paidBooking) {
    try {
      await finalizePaidBooking(deps, paidBooking);
    } catch (error) {
      console.error("Failed to finalize paid booking after webhook:", error);
    }
  }

  if (failedBooking) {
    await releaseFailedBooking(deps, failedBooking);
  }
}
