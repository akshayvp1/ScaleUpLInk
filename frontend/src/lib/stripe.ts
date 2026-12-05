import { loadStripe, type Stripe } from "@stripe/stripe-js";

const publishableKey = import.meta.env.VITE_STRIPE_PUBLIC_KEY as string | undefined;

let stripePromise: Promise<Stripe | null> | null = null;

/** Lazily loads Stripe.js once; resolves to null when no key is configured. */
export function getStripe(): Promise<Stripe | null> {
  if (!stripePromise) {
    stripePromise = publishableKey ? loadStripe(publishableKey) : Promise.resolve(null);
  }
  return stripePromise;
}

export const isStripeConfigured = Boolean(publishableKey);
