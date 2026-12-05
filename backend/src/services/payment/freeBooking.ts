import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";
import { paymentStatus } from "../../constants/paymentStatus";
import { IBooking } from "../../interfaces/IBooking";
import { BookingsModel } from "../../models/bookingModel";
import { assertEventBookable } from "../../utils/eventValidation";
import { uniqueSeatLabels } from "../seat/seatLabels";
import { buildTickets } from "./createSeatPaymentIntent";
import { PaymentDeps } from "./stripeIntents";

/**
 * Books held seats that cost nothing, without going through Stripe.
 * The price is read from the seats themselves, so a paid seat can never be
 * booked this way. The booking is stored as paid with a "free_" reference in
 * place of a Stripe intent id.
 */
export async function bookFreeSeats(
  deps: PaymentDeps,
  eventId: string,
  userId: string,
  seatLabels: string[]
): Promise<IBooking> {
  if (!mongoose.Types.ObjectId.isValid(eventId)) throw new Error("Invalid event id");
  if (!mongoose.Types.ObjectId.isValid(userId)) throw new Error("Invalid user id");

  const labels = uniqueSeatLabels(seatLabels);
  if (labels.length === 0) throw new Error("At least one seat is required.");

  const event = await deps.eventModel.findById(eventId);
  if (!event) throw new Error("Event not found.");
  assertEventBookable(event);

  const hold = await deps.seatService.extendHold(eventId, labels, userId);
  if (!hold.success) {
    throw new Error(
      `Your hold on seat(s) ${hold.failedLabels.join(", ")} has expired. Please go back and reselect your seats.`
    );
  }

  const seats = await deps.seatService.getSeatsByLabels(eventId, labels);
  if (seats.length !== labels.length) throw new Error("One or more selected seats could not be found.");

  const tickets = buildTickets(seats);
  if (tickets.some((ticket) => ticket.price !== 0)) {
    throw new Error("These seats are not free. Please complete the payment.");
  }

  const booking = await BookingsModel.create({
    bookingId: uuidv4(),
    userId: new mongoose.Types.ObjectId(userId),
    eventId: new mongoose.Types.ObjectId(eventId),
    tickets,
    totalAmount: 0,
    stripeSessionId: `free_${uuidv4()}`,
    paymentStatus: paymentStatus.PAID,
  });

  try {
    await deps.seatService.confirmSeatsBooked(eventId, labels, userId, booking._id.toString());
  } catch (error) {
    await BookingsModel.deleteOne({ _id: booking._id });
    throw error;
  }
  return booking;
}
