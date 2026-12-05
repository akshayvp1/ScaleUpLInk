import { Elements } from "@stripe/react-stripe-js";
import { CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../ui/card";
import { ErrorNotice } from "./ErrorNotice";
import { PaymentForm } from "./PaymentForm";
import { SpinnerIcon } from "./SpinnerIcon";
import { stripePromise } from "./stripePromise";

interface PaymentCardProps {
  isLoading: boolean;
  error: string | null;
  notice: string | null;
  clientSecret: string | null;
  total: number;
  onSuccess: (paymentIntentId: string) => void;
}

/** "Payment Information" card: spinner, blocking error, or the Stripe form. */
export function PaymentCard({ isLoading, error, notice, clientSecret, total, onSuccess }: PaymentCardProps) {
  return (
    <Card className="overflow-hidden border-border/70 shadow-soft">
      <div className="h-1 w-full bg-primary" />
      <CardHeader className="border-b border-border bg-card p-4">
        <CardTitle className="flex items-center text-lg font-semibold text-foreground">
          <CheckCircle2 className="mr-2 h-5 w-5 text-primary" />
          Payment Information
        </CardTitle>
        <CardDescription className="text-sm text-muted-foreground">Enter your details to complete the purchase</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 p-5">
        {notice && !error && <ErrorNotice message={notice} />}
        {isLoading ? (
          <div className="flex items-center justify-center">
            <SpinnerIcon className="h-8 w-8 text-primary" />
          </div>
        ) : error ? (
          <ErrorNotice message={error} />
        ) : clientSecret ? (
          <Elements key={clientSecret} stripe={stripePromise} options={{ clientSecret }}>
            <PaymentForm totalPrice={total} onSuccess={onSuccess} />
          </Elements>
        ) : (
          <div className="text-center text-muted-foreground">Initializing payment...</div>
        )}
      </CardContent>
    </Card>
  );
}

export default PaymentCard;
