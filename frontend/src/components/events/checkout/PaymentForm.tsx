import { useState, type FormEvent } from "react";
import { PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Label } from "../../ui/label";
import { ErrorNotice } from "./ErrorNotice";
import { SpinnerIcon } from "./SpinnerIcon";

interface PaymentFormProps {
  totalPrice: number;
  onSuccess: (paymentIntentId: string) => void;
}

const LABEL_CLASS = "text-sm font-medium text-foreground mb-1 block";
const INPUT_CLASS = "border-border focus:border-primary focus:ring-ring";

/** Name, email and Stripe Payment Element; confirms the payment in place. */
export function PaymentForm({ totalPrice, onSuccess }: PaymentFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    if (!stripe || !elements) {
      setError("Stripe.js has not loaded yet.");
      return;
    }
    setIsLoading(true);
    setError(null);

    try {
      const { error: stripeError, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/checkout/confirmation`,
          payment_method_data: { billing_details: { name, email } },
        },
        redirect: "if_required",
      });

      if (stripeError) {
        setError(stripeError.message || "Payment failed.");
      } else if (paymentIntent?.status === "succeeded") {
        // Keep the button disabled: the parent takes over with verification.
        onSuccess(paymentIntent.id);
        return;
      } else if (paymentIntent?.status === "processing") {
        setError("Your payment is processing. We'll confirm shortly — please don't close this page.");
      } else {
        setError("Payment did not succeed.");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred during payment.");
    }
    setIsLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <Label htmlFor="name" className={LABEL_CLASS}>
            Full Name
          </Label>
          <Input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="John Doe"
            required
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <Label htmlFor="email" className={LABEL_CLASS}>
            Email Address
          </Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="your@email.com"
            required
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div>
        <Label className={LABEL_CLASS}>Payment Method</Label>
        <div className="rounded-xl border border-border bg-card p-3">
          <PaymentElement options={{ layout: "tabs" }} />
        </div>
      </div>

      {error && <ErrorNotice message={error} />}

      <Button
        type="submit"
        disabled={isLoading || !stripe || !elements || !email || !name}
        className="w-full rounded-xl py-6 font-semibold shadow-sm transition-all duration-200 hover:shadow-soft disabled:opacity-70"
        size="lg"
      >
        {isLoading ? (
          <div className="flex items-center justify-center">
            <SpinnerIcon className="mr-2 h-5 w-5 text-white" />
            Processing Payment...
          </div>
        ) : (
          `Pay ₹${totalPrice.toFixed(2)}`
        )}
      </Button>
    </form>
  );
}

export default PaymentForm;
