import { Loader2 } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import { SubscriptionCheckout } from "./SubscriptionCheckout";
import type { SubscriptionPlan } from "../../services/subscription/subscriptionService";
import { formatCurrency } from "../../lib/format";

export interface CheckoutState {
  plan: SubscriptionPlan;
  clientSecret: string;
}

interface CheckoutDialogProps {
  checkout: CheckoutState | null;
  activating: boolean;
  onClose: () => void;
  onPaid: (paymentIntentId: string) => void;
}

/** Stripe payment dialog for the chosen plan; shows a spinner while activating. */
export function CheckoutDialog({ checkout, activating, onClose, onPaid }: CheckoutDialogProps) {
  return (
    <Dialog open={checkout !== null} onOpenChange={(open) => !open && !activating && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{checkout?.plan.name}</DialogTitle>
          <DialogDescription>
            {checkout && `${formatCurrency(checkout.plan.price, checkout.plan.currency)} for ${checkout.plan.durationDays} days of Premium.`}
          </DialogDescription>
        </DialogHeader>
        {activating ? (
          <div className="flex flex-col items-center gap-3 py-8 text-sm text-muted-foreground">
            <Loader2 className="size-6 animate-spin" /> Activating your plan…
          </div>
        ) : (
          checkout && <SubscriptionCheckout clientSecret={checkout.clientSecret} amount={checkout.plan.price} onPaid={onPaid} />
        )}
      </DialogContent>
    </Dialog>
  );
}
