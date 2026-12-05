import mongoose from "mongoose";
import { EventModel } from "../../models/eventModel";
import { BookingDetailsResponse } from "./interface/IPaymentService";
import { PaymentDeps } from "./stripeIntents";

/** Returns a booking plus a summary of its event, for the booking's owner only. */
export async function getBookingDetails(
  { paymentRepository }: Pick<PaymentDeps, "paymentRepository">,
  bookingId: string,
  userId: string
): Promise<BookingDetailsResponse> {
  const booking = await paymentRepository.findByBookingId(bookingId);

  if (!booking) {
    throw new Error("Booking not found.");
  }

  if (booking.userId.toString() !== userId) {
    throw new Error("This booking does not belong to you.");
  }

  const event = await EventModel.findById(booking.eventId).lean();
  if (!event) {
    throw new Error("Event not found for this booking.");
  }

  return {
    bookingId: booking.bookingId,
    tickets: booking.tickets,
    totalAmount: booking.totalAmount,
    discount: booking.discount,
    coupon: booking.coupon,
    paymentStatus: booking.paymentStatus,
    createdAt: booking.createdAt,
    event: {
      id: (event._id as mongoose.Types.ObjectId).toString(),
      eventTitle: event.eventTitle,
      eventDescription: event.eventDescription,
      eventType: event.eventType,
      startDate: event.startDate,
      startTime: event.startTime,
      endingDate: event.endingDate,
      endingTime: event.endingTime,
      venueName: event.venueName,
      venueAddress: event.venueAddress,
      city: event.city,
      ageRestriction: event.ageRestriction,
      mainBanner: event.mainBanner,
    },
  };
}
