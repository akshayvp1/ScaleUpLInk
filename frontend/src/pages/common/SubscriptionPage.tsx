import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Crown, ShieldCheck } from "lucide-react";
import { toast } from "react-hot-toast";

import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Skeleton } from "../../components/ui/skeleton";
import { PageHeader } from "../../components/common/PageHeader";
import { CheckoutDialog, type CheckoutState } from "../../components/subscription/CheckoutDialog";
import { PlanOptionCard } from "../../components/subscription/PlanOptionCard";
import { Feature } from "../../components/subscription/PlanFeature";
import subscriptionService, {
  type SubscriptionOverview,
  type SubscriptionPlan,
} from "../../services/subscription/subscriptionService";
import { usePlatformSettings } from "../../context/PlatformSettingsContext";
import { isStripeConfigured } from "../../lib/stripe";
import { formatCurrency, formatDate } from "../../lib/format";
import { getErrorMessage } from "../../lib/apiError";
import { cn } from "../../lib/utils";

export default function SubscriptionPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [overview, setOverview] = useState<SubscriptionOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkout, setCheckout] = useState<CheckoutState | null>(null);
  const [startingPlan, setStartingPlan] = useState<string | null>(null);
  const { settings } = usePlatformSettings();
  const [activating, setActivating] = useState(false);

  const load = useCallback(async () => {
    try {
      setOverview(await subscriptionService.getOverview());
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't load plans"));
    } finally {
      setLoading(false);
    }
  }, []);

  const activate = useCallback(
    async (paymentIntentId: string) => {
      setActivating(true);
      try {
        const status = await subscriptionService.confirm(paymentIntentId);
        setCheckout(null);
        if (status.isActive) toast.success("Welcome to Premium!");
        else toast("Your payment is processing. We'll activate Premium shortly.");
        await load();
      } catch (error) {
        toast.error(getErrorMessage(error, "We couldn't confirm your payment yet."));
      } finally {
        setActivating(false);
      }
    },
    [load]
  );

  useEffect(() => {
    void load();
  }, [load]);

  // Returning from a redirect-based payment method (e.g. UPI / netbanking).
  useEffect(() => {
    const intentId = searchParams.get("payment_intent");
    if (!intentId) return;
    setSearchParams({}, { replace: true });
    void activate(intentId);
  }, [searchParams, setSearchParams, activate]);

  const startCheckout = async (plan: SubscriptionPlan) => {
    if (!isStripeConfigured) {
      toast.error("Payments are not configured. Set VITE_STRIPE_PUBLIC_KEY.");
      return;
    }
    setStartingPlan(plan.code);
    try {
      const { clientSecret } = await subscriptionService.createIntent(plan.code);
      setCheckout({ plan, clientSecret });
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't start checkout"));
    } finally {
      setStartingPlan(null);
    }
  };

  const status = overview?.status;
  const plans = overview?.plans ?? [];
  const featuredCode = plans.find((plan) => plan.isFeatured)?.code;

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <PageHeader
        title="Premium"
        description={`Grow faster on ${settings.general.siteName}: reach investors, pitch your startup and build your network.`}
      />

      {status?.isActive && (
        <Card className="flex-row items-center gap-4 rounded-2xl border-amber-500/30 bg-amber-500/5 p-5">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600">
            <Crown className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">You're on {status.planName ?? "Premium"}</p>
            <p className="text-sm text-muted-foreground">
              Active until {formatDate(status.currentPeriodEnd)}. Renewing early adds time to your current plan.
            </p>
          </div>
        </Card>
      )}

      <div className={cn("grid gap-5 sm:grid-cols-2", plans.length >= 2 ? "lg:grid-cols-3" : "lg:grid-cols-2")}>
        <Card className="gap-4 rounded-2xl border-border/70 p-6 shadow-soft">
          <div>
            <p className="text-sm font-semibold text-muted-foreground">Free</p>
            <p className="mt-1 text-3xl font-bold">{formatCurrency(0, settings.subscription.currency)}</p>
          </div>
          <ul className="flex-1 space-y-2 text-sm">
            <Feature>Connect with entrepreneurs</Feature>
            <Feature>Post updates, photos and videos</Feature>
            <Feature>
              Up to {status?.freeInvestorConnectionLimit ?? 1} investor connection
              {(status?.freeInvestorConnectionLimit ?? 1) === 1 ? "" : "s"}
            </Feature>
          </ul>
          <Button variant="outline" disabled>
            {status?.isActive ? "Included" : "Current plan"}
          </Button>
        </Card>

        {loading
          ? Array.from({ length: 2 }).map((_, index) => <Skeleton key={index} className="h-80 rounded-2xl" />)
          : plans.map((plan) => (
              <PlanOptionCard
                key={plan.id}
                plan={plan}
                plans={plans}
                highlighted={plan.code === featuredCode}
                isActive={Boolean(status?.isActive)}
                startingPlan={startingPlan}
                onSelect={(item) => void startCheckout(item)}
              />
            ))}
      </div>

      {!loading && plans.length === 0 && (
        <p className="text-center text-sm text-muted-foreground">Premium plans are not available right now.</p>
      )}

      {overview && overview.history.length > 0 && (
        <Card className="gap-3 rounded-2xl border-border/70 p-6 shadow-soft">
          <p className="font-semibold">Billing history</p>
          <ul className="divide-y divide-border/70 text-sm">
            {overview.history.map((payment) => (
              <li key={payment._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span>{payment.planName ?? payment.plan}</span>
                <span className="text-muted-foreground">
                  {formatDate(payment.periodStart)} – {formatDate(payment.periodEnd)}
                </span>
                <span className="font-medium">{formatCurrency(payment.amount, payment.currency)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="size-4" /> One-time payment per period. No automatic renewal.
      </p>

      <CheckoutDialog
        checkout={checkout}
        activating={activating}
        onClose={() => setCheckout(null)}
        onPaid={(intentId) => void activate(intentId)}
      />
    </div>
  );
}
