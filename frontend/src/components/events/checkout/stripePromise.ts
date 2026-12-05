import { loadStripe } from "@stripe/stripe-js";

const stripePublishableKey = import.meta.env.VITE_STRIPE_PUBLIC_KEY as string | undefined;
if (!stripePublishableKey) {
  throw new Error("VITE_STRIPE_PUBLIC_KEY is not defined in the environment variables.");
}

/** Stripe.js, loaded once for the ticket checkout. */
export const stripePromise = loadStripe(stripePublishableKey);
