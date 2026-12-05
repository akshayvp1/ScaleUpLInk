import { injectable, inject } from "tsyringe";
import { Request, Response } from "express";
import Stripe from "stripe";
import { IPaymentController } from "./interface/IPaymentController";
import PaymentService from "../../services/payment/paymentService";
import stripe from "../../config/stripe";
import SubscriptionService from "../../services/subscription/subscriptionService";
import { SUBSCRIPTION_PAYMENT_KIND } from "../../constants/subscription";
import { errorMessageOf, requireUserId, ticketErrorStatus, verifyPaymentErrorStatus } from "./paymentHttp";

const stripeWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET as string;

@injectable()
class PaymentController implements IPaymentController {
  constructor(
    @inject("PaymentService") private paymentService: PaymentService,
    @inject("SubscriptionService") private subscriptionService: SubscriptionService
  ) {}

  createPaymentIntent = async (req: Request, res: Response): Promise<void> => {
    try {
      const { eventId, seats, isRetry, paymentIntentId } = req.body;
      const userId = requireUserId(req, res);
      if (!userId) return;

      if (!Array.isArray(seats) || seats.length === 0) {
        res.status(400).json({ success: false, message: "At least one seat is required." });
        return;
      }

      const seatLabels: string[] = seats.map((s: { seatLabel: string }) => s.seatLabel);
      const paymentIntent = await this.paymentService.createPaymentIntent(
        eventId,
        userId,
        seatLabels,
        isRetry,
        paymentIntentId
      );

      res.status(200).json({ success: true, clientSecret: paymentIntent.client_secret });
    } catch (error: unknown) {
      console.error("Error creating payment intent:", error);
      res.status(500).json({
        success: false,
        message: "Internal Server Error",
        error: errorMessageOf(error) || "Something went wrong",
      });
    }
  };

  // Mounted with a raw body parser in app.ts so the signature can be checked.
  /** Books seats priced at 0 without Stripe; the service re-checks every price. */
  bookFreeSeats = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;
      const { eventId, seatLabels } = req.body;
      if (!eventId || !Array.isArray(seatLabels) || seatLabels.length === 0) {
        res.status(400).json({ success: false, message: "eventId and seatLabels are required." });
        return;
      }
      const booking = await this.paymentService.bookFreeSeats(eventId, userId, seatLabels);
      res.status(201).json({ success: true, bookingId: booking.bookingId });
    } catch (error: unknown) {
      res.status(409).json({ success: false, message: errorMessageOf(error) || "Couldn't book these seats." });
    }
  };

  handleWebhook = async (req: Request, res: Response): Promise<void> => {
    const sig = req.headers["stripe-signature"] as string;

    try {
      if (!sig) {
        throw new Error("No Stripe signature found");
      }

      const event = stripe.webhooks.constructEvent(req.body, sig, stripeWebhookSecret);

      // Subscription payments have no booking; route them separately.
      const intent = event.data.object as Stripe.PaymentIntent;
      if (event.type.startsWith("payment_intent.") && intent?.metadata?.kind === SUBSCRIPTION_PAYMENT_KIND) {
        await this.subscriptionService.handlePaymentIntent(intent);
      } else {
        await this.paymentService.handleWebhookEvent(event);
      }
      res.status(200).json({ received: true });
    } catch (error: unknown) {
      const message = errorMessageOf(error);
      console.error("Stripe Webhook Error:", message);
      res.status(400).json({ success: false, message: message || "Webhook error" });
    }
  };

  verifyPayment = async (req: Request, res: Response): Promise<void> => {
    try {
      const { paymentIntentId } = req.params;
      const userId = requireUserId(req, res);
      if (!userId) return;

      const payment = await this.paymentService.verifyPayment(paymentIntentId as string, userId);
      if (!payment) {
        res.status(404).json({ success: false, message: "Payment not found" });
        return;
      }
      res.status(200).json({ success: true, payment });
    } catch (error: unknown) {
      console.error("Error verifying payment:", error);
      const message = errorMessageOf(error) || "Failed to verify payment";
      const status = verifyPaymentErrorStatus(message);
      res.status(status).json({
        success: false,
        message: status === 500 ? "Failed to verify payment" : message,
      });
    }
  };

  // Called by the frontend right after verifyPayment confirms
  // paymentStatus === "paid". The service independently re-checks that
  // before touching any seat, so this endpoint is safe even if called
  // directly without a real payment.
  confirmSeatsBooked = async (req: Request, res: Response): Promise<void> => {
    try {
      const { eventId, seatLabels, bookingId } = req.body;
      const userId = requireUserId(req, res);
      if (!userId) return;

      if (!eventId || !Array.isArray(seatLabels) || seatLabels.length === 0 || !bookingId) {
        res.status(400).json({
          success: false,
          message: "eventId, seatLabels, and bookingId are required.",
        });
        return;
      }

      const booking = await this.paymentService.confirmSeatsBooked(eventId, seatLabels, userId, bookingId);
      res.status(200).json({ success: true, booking });
    } catch (error: unknown) {
      console.error("Error confirming seats as booked:", error);
      res.status(409).json({
        success: false,
        message: errorMessageOf(error) || "Failed to confirm seats as booked.",
      });
    }
  };

  verifyTicket = async (req: Request, res: Response): Promise<void> => {
    try {
      const { qrCode } = req.params;
      const userId = requireUserId(req, res);
      if (!userId) return;

      const result = await this.paymentService.verifyTicket(qrCode as string, userId, req.user?.role);
      res.status(200).json({ success: true, ticket: result });
    } catch (error: unknown) {
      console.error("Error verifying ticket:", error);
      const message = errorMessageOf(error) || "Failed to verify ticket";
      res.status(ticketErrorStatus(message)).json({ success: false, message });
    }
  };

  checkInTicket = async (req: Request, res: Response): Promise<void> => {
    try {
      const { qrCode } = req.params;
      const userId = requireUserId(req, res);
      if (!userId) return;

      const result = await this.paymentService.checkInTicket(qrCode as string, userId, req.user?.role);
      const ok = result.valid || result.checkedIn;
      res.status(ok ? 200 : 409).json({ success: ok, ticket: result });
    } catch (error: unknown) {
      console.error("Error checking in ticket:", error);
      const message = errorMessageOf(error) || "Failed to check in ticket";
      res.status(ticketErrorStatus(message)).json({ success: false, message });
    }
  };

  getBookingDetails = async (req: Request, res: Response): Promise<void> => {
    try {
      const { bookingId } = req.params;
      const userId = requireUserId(req, res);
      if (!userId) return;

      const details = await this.paymentService.getBookingDetails(bookingId as string, userId);
      res.status(200).json({ success: true, booking: details });
    } catch (error: unknown) {
      console.error("Error fetching booking details:", error);
      res.status(404).json({
        success: false,
        message: errorMessageOf(error) || "Booking not found.",
      });
    }
  };
}

export default PaymentController;
