import { useState, type FormEvent } from "react";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { Loader2, Lock } from "lucide-react";

import { Button } from "../ui/button";
import { getStripe } from "../../lib/stripe";
import { formatCurrency } from "../../lib/format";

interface SubscriptionCheckoutProps {
  clientSecret: string;
  amount: number;
  onPaid: (paymentIntentId: string) => void;
}

function CheckoutForm({ amount, onPaid }: Omit<SubscriptionCheckoutProps, "clientSecret">) {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!stripe || !elements) return;

    setPaying(true);
    setError(null);
    const result = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: `${window.location.origin}/subscription` },
      redirect: "if_required",
    });

    if (result.error) {
      setError(result.error.message ?? "Payment failed. Please try another method.");
      setPaying(false);
      return;
    }
    if (result.paymentIntent?.status === "succeeded" || result.paymentIntent?.status === "processing") {
      onPaid(result.paymentIntent.id);
      return;
    }
    setError("Payment was not completed.");
    setPaying(false);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <PaymentElement options={{ layout: "tabs" }} />
      {error && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
      <Button type="submit" className="w-full" size="lg" disabled={!stripe || paying}>
        {paying ? <Loader2 className="animate-spin" /> : <Lock />}
        Pay {formatCurrency(amount)}
      </Button>
      <p className="text-center text-xs text-muted-foreground">Payments are processed securely by Stripe.</p>
    </form>
  );
}

export function SubscriptionCheckout({ clientSecret, amount, onPaid }: SubscriptionCheckoutProps) {
  return (
    <Elements stripe={getStripe()} options={{ clientSecret, appearance: { theme: "stripe" } }}>
      <CheckoutForm amount={amount} onPaid={onPaid} />
    </Elements>
  );
}

export default SubscriptionCheckout;
