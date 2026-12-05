import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Crown } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { onAppEvent } from "../../lib/appEvents";
import platformService, { type SubscriptionPlan } from "../../services/platform/platformService";
import { cheapestMonthly } from "../../lib/plans";
import { formatCurrency } from "../../lib/format";

/**
 * Global upgrade prompt. Any feature that hits a 402 from the API emits
 * "subscription:required" and this dialog takes it from there.
 */
export function UpgradeDialog() {
  const navigate = useNavigate();
  const [message, setMessage] = useState<string | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);

  useEffect(() => onAppEvent("subscription:required", ({ message: text }) => setMessage(text)), []);

  // Plans are admin-managed, so load them when the dialog opens.
  useEffect(() => {
    if (message === null) return;
    platformService.getPlans().then(setPlans).catch(() => setPlans([]));
  }, [message]);

  const fromPrice = cheapestMonthly(plans);
  const features = [...new Set(plans.flatMap((plan) => plan.features))].slice(0, 4);

  return (
    <Dialog open={message !== null} onOpenChange={(open) => !open && setMessage(null)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="items-center text-center sm:text-center">
          <div className="mb-2 flex size-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600">
            <Crown className="size-7" />
          </div>
          <DialogTitle>Upgrade to Premium</DialogTitle>
          <DialogDescription>{message}</DialogDescription>
        </DialogHeader>
        <ul className="space-y-2 rounded-xl bg-muted/50 p-4 text-sm">
          {(features.length ? features : ["Unlimited connections with investors", "Premium badge on your profile"]).map(
            (feature) => (
              <li key={feature}>• {feature}</li>
            )
          )}
        </ul>
        <DialogFooter className="sm:justify-center">
          <Button variant="outline" onClick={() => setMessage(null)}>
            Not now
          </Button>
          <Button
            onClick={() => {
              setMessage(null);
              navigate("/subscription");
            }}
          >
            See plans
            {fromPrice !== null && ` · from ${formatCurrency(Math.round(fromPrice), plans[0]?.currency)}/month`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default UpgradeDialog;
