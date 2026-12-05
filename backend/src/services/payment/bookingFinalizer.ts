import stripe from "../../config/stripe";
import { paymentStatus } from "../../constants/paymentStatus";
import { IBooking } from "../../interfaces/IBooking";
import { PaymentDeps } from "./stripeIntents";

const seatLabelsOf = (booking: IBooking): string[] =>
  (booking.tickets ?? []).map((ticket) => ticket.seatLabel);

/**
 * Turns a fully paid booking's seat holds into booked seats. Called from
 * both the Stripe webhook and payment verification so seats are finalized
 * even if the buyer closes the tab right after paying.
 *
 * If the hold was lost while payment was in flight we refund automatically
 * rather than leaving a paid booking without seats.
 */
export async function finalizePaidBooking(
  { seatService, paymentRepository }: Pick<PaymentDeps, "seatService" | "paymentRepository">,
  booking: IBooking
): Promise<void> {
  const bookingMongoId = booking._id
    ? booking._id.toString()
    : (booking as unknown as { id?: string }).id;

  if (!bookingMongoId) return;

  try {
    await seatService.confirmSeatsBooked(
      booking.eventId.toString(),
      seatLabelsOf(booking),
      booking.userId.toString(),
      bookingMongoId
    );
  } catch (confirmError) {
    console.error("Seat hold expired before payment finalization; issuing refund:", confirmError);

    try {
      await stripe.refunds.create({ payment_intent: booking.stripeSessionId });
      await paymentRepository.updatePayment(booking.stripeSessionId, {
        paymentStatus: paymentStatus.REFUNDED,
      });
    } catch (refundError) {
      console.error("Automatic refund failed for unseated booking:", refundError);
    }
  }
}

/** Frees the seats held for a booking whose payment failed or was cancelled. */
export async function releaseFailedBooking(
  { seatService }: Pick<PaymentDeps, "seatService">,
  booking: IBooking
): Promise<void> {
  try {
    await seatService.releaseSeats(
      booking.eventId.toString(),
      seatLabelsOf(booking),
      booking.userId.toString()
    );
  } catch (error) {
    console.error("Failed to release seats for failed payment:", error);
  }
}
