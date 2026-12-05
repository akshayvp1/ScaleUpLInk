import { Loader2 } from "lucide-react";

import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import type { SubscriptionPlan } from "../../services/subscription/subscriptionService";
import { durationLabel, pricePerMonth, savingsPercent } from "../../lib/plans";
import { formatCurrency } from "../../lib/format";
import { cn } from "../../lib/utils";
import { Feature } from "./PlanFeature";

const FALLBACK_FEATURES = ["Unlimited connections with investors", "Premium badge on your profile"];

interface PlanOptionCardProps {
  plan: SubscriptionPlan;
  plans: SubscriptionPlan[];
  highlighted: boolean;
  isActive: boolean;
  startingPlan: string | null;
  onSelect: (plan: SubscriptionPlan) => void;
}

/** Pricing card for one Premium plan with its upgrade / extend button. */
export function PlanOptionCard({ plan, plans, highlighted, isActive, startingPlan, onSelect }: PlanOptionCardProps) {
  const savings = savingsPercent(plan, plans);
  const period = durationLabel(plan.durationDays);
  const features = plan.features.length ? plan.features : FALLBACK_FEATURES;
  return (
    <Card
      className={cn(
        "relative gap-4 rounded-2xl p-6 shadow-soft",
        highlighted ? "border-primary ring-1 ring-primary/40" : "border-border/70"
      )}
    >
      {(highlighted || savings > 0) && (
        <Badge className="absolute -top-3 left-6">{savings > 0 ? `Save ${savings}%` : "Most popular"}</Badge>
      )}
      <div>
        <p className="text-sm font-semibold text-muted-foreground">{plan.name}</p>
        <p className="mt-1 text-3xl font-bold">
          {formatCurrency(plan.price, plan.currency)}
          <span className="text-base font-medium text-muted-foreground">/{period}</span>
        </p>
        {period !== "month" && plan.durationDays >= 60 && (
          <p className="text-xs text-muted-foreground">
            ≈ {formatCurrency(Math.round(pricePerMonth(plan)), plan.currency)}/month
          </p>
        )}
        {plan.description && <p className="mt-2 text-sm text-muted-foreground">{plan.description}</p>}
      </div>
      <ul className="flex-1 space-y-2 text-sm">
        {features.map((feature) => (
          <Feature key={feature}>{feature}</Feature>
        ))}
      </ul>
      <Button
        variant={highlighted ? "default" : "outline"}
        onClick={() => onSelect(plan)}
        disabled={startingPlan !== null}
      >
        {startingPlan === plan.code && <Loader2 className="animate-spin" />}
        {isActive ? "Extend" : "Upgrade"} · {formatCurrency(plan.price, plan.currency)}
      </Button>
    </Card>
  );
}
