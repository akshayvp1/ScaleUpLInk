import { Archive, Check, Pencil, Star, Trash2 } from "lucide-react";

import { Card } from "../../ui/card";
import { Button } from "../../ui/button";
import { StatusBadge } from "../shared/AdminUI";
import type { SubscriptionPlan } from "../../../services/admin/adminService";
import { formatCurrency } from "../../../lib/format";
import { durationLabel, pricePerMonth } from "../../../lib/plans";

interface PlanCardProps {
  plan: SubscriptionPlan;
  onEdit: (plan: SubscriptionPlan) => void;
  onToggleActive: (plan: SubscriptionPlan) => void;
  onDelete: (plan: SubscriptionPlan) => void;
}

/** Admin summary card for one subscription plan. */
export function PlanCard({ plan, onEdit, onToggleActive, onDelete }: PlanCardProps) {
  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 font-semibold">
            {plan.name}
            {plan.isFeatured && <Star className="size-4 fill-amber-400 text-amber-400" aria-label="Featured" />}
          </p>
          <p className="font-mono text-xs text-muted-foreground">{plan.code}</p>
        </div>
        {plan.isActive ? <StatusBadge tone="success">Live</StatusBadge> : <StatusBadge tone="neutral">Hidden</StatusBadge>}
      </div>
      <div>
        <p className="text-2xl font-bold">
          {formatCurrency(plan.price, plan.currency)}
          <span className="text-sm font-medium text-muted-foreground"> / {durationLabel(plan.durationDays)}</span>
        </p>
        <p className="text-xs text-muted-foreground">
          {plan.durationDays} days · ≈ {formatCurrency(Math.round(pricePerMonth(plan)), plan.currency)}/month
        </p>
      </div>
      {plan.description && <p className="text-sm text-muted-foreground">{plan.description}</p>}
      {plan.features.length > 0 && (
        <ul className="space-y-1 text-sm">
          {plan.features.map((feature) => (
            <li key={feature} className="flex gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" /> {feature}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-auto flex flex-wrap gap-2 border-t pt-4">
        <Button size="sm" variant="outline" onClick={() => onEdit(plan)}>
          <Pencil /> Edit
        </Button>
        <Button size="sm" variant="outline" onClick={() => onToggleActive(plan)}>
          <Archive /> {plan.isActive ? "Hide" : "Publish"}
        </Button>
        <Button size="sm" variant="ghost" className="ml-auto text-destructive" onClick={() => onDelete(plan)} aria-label="Delete plan">
          <Trash2 />
        </Button>
      </div>
    </Card>
  );
}
