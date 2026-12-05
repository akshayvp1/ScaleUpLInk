import Stripe from "stripe";
import { Model } from "mongoose";
import stripe from "../../config/stripe";
import PaymentRepository from "../../repositories/payment/PaymentRepository";
import { ISeatService } from "../seat/ISeatService";
import { EventDocument } from "../../interfaces/IEvent";
import { paymentStatus } from "../../constants/paymentStatus";

/** Collaborators the payment helpers need; PaymentService passes its injected deps. */
export interface PaymentDeps {
  paymentRepository: PaymentRepository;
  seatService: ISeatService;
  eventModel: Model<EventDocument>;
}

/** Intent states where the customer has not paid yet and the intent can still be reused or cancelled. */
export const OPEN_INTENT_STATUSES: readonly string[] = [
  "requires_payment_method",
  "requires_confirmation",
  "requires_action",
];

export const isOpenIntent = (intent: Stripe.PaymentIntent): boolean =>
  OPEN_INTENT_STATUSES.includes(intent.status);

export const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : "Unknown error";

export async function retrievePaymentIntent(paymentIntentId: string): Promise<Stripe.PaymentIntent> {
  try {
    return await stripe.paymentIntents.retrieve(paymentIntentId);
  } catch (error) {
    console.error("Error retrieving payment intent:", error);
    throw new Error(`Failed to retrieve payment intent: ${errorMessage(error)}`);
  }
}

export async function cancelPayment(
  paymentRepository: PaymentRepository,
  paymentIntentId: string
): Promise<void> {
  try {
    const existing = await paymentRepository.getPaymentByIntentId(paymentIntentId);

    // Never let a stale cleanup attempt cancel/downgrade a payment that has
    // already succeeded (or been refunded).
    if (
      existing &&
      (existing.paymentStatus === paymentStatus.PAID ||
        existing.paymentStatus === paymentStatus.REFUNDED)
    ) {
      return;
    }

    await stripe.paymentIntents.cancel(paymentIntentId);
    await paymentRepository.updatePayment(paymentIntentId, {
      paymentStatus: paymentStatus.FAILED,
    });
  } catch (error) {
    console.error("Error cancelling payment:", error);
    throw new Error(`Failed to cancel payment: ${errorMessage(error)}`);
  }
}
