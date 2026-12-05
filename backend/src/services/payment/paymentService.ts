import { injectable, inject } from "tsyringe";
import Stripe from "stripe";
import { Model } from "mongoose";
import {
  BookingDetailsResponse,
  IPaymentService,
  TicketVerificationResponse,
} from "./interface/IPaymentService";
import PaymentRepository from "../../repositories/payment/PaymentRepository";
import { ISeatService } from "../seat/ISeatService";
import { IBooking } from "../../interfaces/IBooking";
import { EventDocument } from "../../interfaces/IEvent";
import { PaymentDeps, cancelPayment, retrievePaymentIntent } from "./stripeIntents";
import { createSeatPaymentIntent } from "./createSeatPaymentIntent";
import { bookFreeSeats } from "./freeBooking";
import { handlePaymentWebhookEvent } from "./paymentWebhook";
import { confirmBookingSeats, failStalePayments, verifyPayment } from "./paymentVerification";
import { checkInTicket, verifyTicket } from "./ticketVerification";
import { getBookingDetails } from "./bookingDetails";

/**
 * Event-ticket payments (Stripe PaymentIntents backed by seat holds). The
 * logic lives in the sibling modules; this class wires in the injected deps.
 */
@injectable()
class PaymentService implements IPaymentService {
  private readonly deps: PaymentDeps;

  constructor(
    @inject("PaymentRepository") paymentRepository: PaymentRepository,
    @inject("SeatService") seatService: ISeatService,
    @inject("EventModel") eventModel: Model<EventDocument>
  ) {
    this.deps = { paymentRepository, seatService, eventModel };
  }

  retrievePaymentIntent(paymentIntentId: string): Promise<Stripe.PaymentIntent> {
    return retrievePaymentIntent(paymentIntentId);
  }

  cancelPayment(paymentIntentId: string): Promise<void> {
    return cancelPayment(this.deps.paymentRepository, paymentIntentId);
  }

  createPaymentIntent(
    eventId: string,
    userId: string,
    seatLabels: string[],
    isRetry = false,
    paymentIntentId?: string
  ): Promise<Stripe.PaymentIntent> {
    return createSeatPaymentIntent(this.deps, eventId, userId, seatLabels, isRetry, paymentIntentId);
  }

  handleWebhookEvent(event: Stripe.Event): Promise<void> {
    return handlePaymentWebhookEvent(this.deps, event);
  }

  bookFreeSeats(eventId: string, userId: string, seatLabels: string[]): Promise<IBooking> {
    return bookFreeSeats(this.deps, eventId, userId, seatLabels);
  }

  verifyPayment(paymentIntentId: string, userId: string): Promise<IBooking> {
    return verifyPayment(this.deps, paymentIntentId, userId);
  }

  confirmSeatsBooked(
    eventId: string,
    seatLabels: string[],
    userId: string,
    bookingId: string
  ): Promise<IBooking> {
    return confirmBookingSeats(this.deps, eventId, seatLabels, userId, bookingId);
  }

  verifyTicket(
    qrCode: string,
    requesterId: string,
    requesterRole?: string
  ): Promise<TicketVerificationResponse> {
    return verifyTicket(this.deps, qrCode, requesterId, requesterRole);
  }

  checkInTicket(
    qrCode: string,
    requesterId: string,
    requesterRole?: string
  ): Promise<TicketVerificationResponse> {
    return checkInTicket(this.deps, qrCode, requesterId, requesterRole);
  }

  handleStateTransactions(): Promise<void> {
    return failStalePayments(this.deps);
  }

  getBookingDetails(bookingId: string, userId: string): Promise<BookingDetailsResponse> {
    return getBookingDetails(this.deps, bookingId, userId);
  }
}

export default PaymentService;
