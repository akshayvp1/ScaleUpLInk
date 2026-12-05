import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import StripeService from "../../../services/stripe/stripeService";
import { getErrorMessage } from "../../../lib/apiError";
import seatService from "../../../services/seat/seatServics";
import { useHoldCountdown } from "./useHoldCountdown";
import type { CheckoutState } from "./types";

const errorText = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

/** Fire-and-forget release of the seats held for this checkout. */
const releaseHeldSeats = (current: CheckoutState) => {
  seatService
    .releaseSeats(current.event.id, current.selectedSeats.map((s) => s.seatLabel))
    .catch(() => {});
};

/**
 * Checkout flow: creates the payment intent, watches the seat hold, releases
 * held seats when the hold expires or the user leaves, and verifies/books
 * after Stripe confirms the payment.
 */
export function useCheckoutPayment(state: CheckoutState | undefined) {
  const navigate = useNavigate();
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  /** Blocking error: replaces the payment form. */
  const [error, setError] = useState<string | null>(null);
  /** Non-blocking message shown above a fresh payment form (after a failed verification). */
  const [notice, setNotice] = useState<string | null>(null);
  const [activeStep, setActiveStep] = useState(1);
  const [isConfirming, setIsConfirming] = useState(false);
  const [retryPaymentIntentId, setRetryPaymentIntentId] = useState<string | undefined>(undefined);
  const hasInitiatedPayment = useRef(false);
  const hasReleasedSeats = useRef(false);
  const paymentSucceeded = useRef(false);
  const releaseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Lets the unmount-only cleanup read current values without depending on them.
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const holdCountdown = useHoldCountdown(!!state && !paymentSucceeded.current);

  useEffect(() => {
    if (!state?.event || !state.totalPrice || state.selectedSeats.length === 0) return;
    if (clientSecret || hasInitiatedPayment.current) return;

    hasInitiatedPayment.current = true;
    setIsLoading(true);
    StripeService.createPaymentIntent(state.event.id, state.selectedSeats, !!retryPaymentIntentId, retryPaymentIntentId)
      .then(({ clientSecret: secret }) => {
        setClientSecret(secret);
        setActiveStep(2);
      })
      .catch((err: unknown) => {
        setError(errorText(err, "Failed to initialize payment."));
        hasInitiatedPayment.current = false;
      })
      .finally(() => setIsLoading(false));
  }, [state, retryPaymentIntentId, clientSecret]);

  // Hold expiry: no cleanup, so it only fires when the countdown actually reaches 0.
  useEffect(() => {
    if (!state || paymentSucceeded.current) return;
    if (holdCountdown.secondsLeft === 0 && !hasReleasedSeats.current) {
      hasReleasedSeats.current = true;
      releaseHeldSeats(state);
      setError("Your seat hold expired. Please go back and select your seats again.");
    }
  }, [holdCountdown.secondsLeft, state]);

  // Real unmount only (empty deps): the user navigated away mid-checkout.
  // The release is deferred so a StrictMode remount can cancel it.
  useEffect(() => {
    if (releaseTimeoutRef.current) {
      clearTimeout(releaseTimeoutRef.current);
      releaseTimeoutRef.current = null;
    }
    return () => {
      releaseTimeoutRef.current = setTimeout(() => {
        if (!paymentSucceeded.current && !hasReleasedSeats.current && stateRef.current) {
          hasReleasedSeats.current = true;
          releaseHeldSeats(stateRef.current);
        }
      }, 0);
    };
  }, []);

  const failVerification = (message: string, paymentIntentId: string) => {
    // Start a fresh intent (flagged as a retry) instead of leaving the user stuck.
    setNotice(message);
    setRetryPaymentIntentId(paymentIntentId);
    setClientSecret(null);
    hasInitiatedPayment.current = false;
    setIsConfirming(false);
  };

  // Verifies payment, flips the held seats to "booked", then opens the booking page.
  const handlePaymentSuccess = async (paymentIntentId: string) => {
    if (!state || isConfirming) return;
    setIsConfirming(true);
    setNotice(null);
    try {
      const payment = await StripeService.verifyPayment(paymentIntentId);
      if (payment.paymentStatus !== "paid") {
        failVerification(`Payment verification failed. Status: ${payment.paymentStatus}`, paymentIntentId);
        return;
      }
      await StripeService.confirmSeatsBooked(state.event.id, state.selectedSeats.map((s) => s.seatLabel), payment.bookingId);
      paymentSucceeded.current = true;
      hasReleasedSeats.current = true; // the seats are booked now; never release them
      navigate(`/checkout/booking/${payment.bookingId}`, { replace: true });
    } catch (err: unknown) {
      failVerification(errorText(err, "Failed to verify payment."), paymentIntentId);
    }
  };

  // Free seats skip Stripe: the server re-checks that every seat costs 0 and books them directly.
  const confirmFreeBooking = async () => {
    if (!state || isConfirming) return;
    setIsConfirming(true);
    setNotice(null);
    try {
      const bookingId = await StripeService.bookFreeSeats(state.event.id, state.selectedSeats.map((s) => s.seatLabel));
      paymentSucceeded.current = true;
      hasReleasedSeats.current = true;
      navigate(`/checkout/booking/${bookingId}`, { replace: true });
    } catch (err: unknown) {
      setNotice(getErrorMessage(err, "Couldn't confirm the booking. Please try again."));
      setIsConfirming(false);
    }
  };

  return { clientSecret, isLoading, error, notice, activeStep, isConfirming, holdCountdown, handlePaymentSuccess, confirmFreeBooking };
}
