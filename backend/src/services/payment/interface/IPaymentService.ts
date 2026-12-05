import Stripe from "stripe";
import { IBooking, ITicket } from "../../../interfaces/IBooking";

export interface BookingEventSummary {
  id: string;
  eventTitle: string;
  eventDescription: string;
  eventType: string;
  startDate: Date;
  startTime: string;
  endingDate: Date;
  endingTime?: string;
  venueName: string;
  venueAddress?: string;
  city: string;
  ageRestriction: boolean;
  mainBanner: string;
}

export interface BookingDetailsResponse {
  bookingId: string;
  tickets: ITicket[];
  totalAmount: number;
  discount?: number;
  coupon?: string | null;
  paymentStatus: string;
  createdAt?: Date;
  event: BookingEventSummary;
}

export interface TicketVerificationResponse {
  valid: boolean;
  message: string;
  checkedIn: boolean;
  ticket?: ITicket;
  bookingId?: string;
  eventId?: string;
  eventTitle?: string;
  eventStartDate?: Date;
  eventStartTime?: string;
  venueName?: string;
  city?: string;
}

export interface IPaymentService {
  createPaymentIntent(
    eventId: string,
    userId: string,
    seatLabels: string[],
    isRetry?: boolean,
    paymentIntentId?: string
  ): Promise<Stripe.PaymentIntent>;
  retrievePaymentIntent(paymentIntentId: string): Promise<Stripe.PaymentIntent>;
  cancelPayment(paymentIntentId: string): Promise<void>;
  handleWebhookEvent(event: Stripe.Event): Promise<void>;
  bookFreeSeats(eventId: string, userId: string, seatLabels: string[]): Promise<IBooking>;
  verifyPayment(paymentIntentId: string, userId: string): Promise<IBooking>;
  confirmSeatsBooked(
    eventId: string,
    seatLabels: string[],
    userId: string,
    bookingId: string
  ): Promise<IBooking>;
  getBookingDetails(bookingId: string, userId: string): Promise<BookingDetailsResponse>;
  verifyTicket(
    qrCode: string,
    requesterId: string,
    requesterRole?: string
  ): Promise<TicketVerificationResponse>;
  checkInTicket(
    qrCode: string,
    requesterId: string,
    requesterRole?: string
  ): Promise<TicketVerificationResponse>;
  handleStateTransactions(): Promise<void>;
}