import { useCallback, useEffect, useState } from "react";
import { Archive, Check, Pencil, Plus, Star, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Switch } from "../../components/ui/switch";
import { Textarea } from "../../components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../components/ui/dialog";
import { PageHeader } from "../../components/common/PageHeader";
import { ConfirmDialog } from "../../components/common/ConfirmDialog";
import { DataState, StatusBadge } from "../../components/admin/shared/AdminUI";
import { platformAdminService, type PlanPayload, type SubscriptionPlan } from "../../services/admin/adminService";
import { getErrorMessage } from "../../lib/apiError";
import { formatCurrency } from "../../lib/format";
import { durationLabel, pricePerMonth } from "../../lib/plans";
import { emitAppEvent } from "../../lib/appEvents";

const EMPTY_FORM = {
  code: "",
  name: "",
  description: "",
  price: "",
  durationDays: "30",
  features: "",
  isActive: true,
  isFeatured: false,
  sortOrder: "0",
};
type PlanForm = typeof EMPTY_FORM;

const DURATION_PRESETS = [
  { label: "1 month", days: 30 },
  { label: "3 months", days: 90 },
  { label: "6 months", days: 180 },
  { label: "1 year", days: 365 },
];

const toForm = (plan: SubscriptionPlan): PlanForm => ({
  code: plan.code,
  name: plan.name,
  description: plan.description,
  price: String(plan.price),
  durationDays: String(plan.durationDays),
  features: plan.features.join("\n"),
  isActive: plan.isActive,
  isFeatured: plan.isFeatured,
  sortOrder: String(plan.sortOrder),
});

const toPayload = (form: PlanForm): PlanPayload => ({
  code: form.code.trim().toLowerCase(),
  name: form.name.trim(),
  description: form.description.trim(),
  price: Number(form.price),
  durationDays: Number(form.durationDays),
  features: form.features
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean),
  isActive: form.isActive,
  isFeatured: form.isFeatured,
  sortOrder: Number(form.sortOrder) || 0,
});

const PlanManagement = () => {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<SubscriptionPlan | "new" | null>(null);
  const [form, setForm] = useState<PlanForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<SubscriptionPlan | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setPlans(await platformAdminService.listPlans());
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't load plans."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openEditor = (plan: SubscriptionPlan | "new") => {
    setForm(plan === "new" ? EMPTY_FORM : toForm(plan));
    setEditing(plan);
  };

  const set = <K extends keyof PlanForm>(key: K, value: PlanForm[K]) => setForm((prev) => ({ ...prev, [key]: value }));

  const save = async () => {
    const payload = toPayload(form);
    if (!payload.name || !payload.code) return toast.error("Name and code are required");
    if (!(payload.price > 0)) return toast.error("Enter a price greater than 0");
    if (!(payload.durationDays >= 1)) return toast.error("Duration must be at least 1 day");

    setSaving(true);
    try {
      // Only one plan can be the highlighted one.
      if (payload.isFeatured) {
        await Promise.all(
          plans
            .filter((plan) => plan.isFeatured && (editing === "new" || plan.id !== editing?.id))
            .map((plan) => platformAdminService.updatePlan(plan.id, { isFeatured: false }))
        );
      }
      if (editing === "new") await platformAdminService.createPlan(payload);
      else if (editing) await platformAdminService.updatePlan(editing.id, payload);
      toast.success(editing === "new" ? "Plan created" : "Plan updated");
      setEditing(null);
      emitAppEvent("settings:changed", undefined);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't save the plan."));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (plan: SubscriptionPlan) => {
    try {
      await platformAdminService.updatePlan(plan.id, { isActive: !plan.isActive });
      setPlans((prev) => prev.map((item) => (item.id === plan.id ? { ...item, isActive: !plan.isActive } : item)));
      toast.success(plan.isActive ? "Plan hidden from members" : "Plan is live");
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't update the plan."));
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      const result = await platformAdminService.deletePlan(deleting.id);
      toast.success(result.message);
      setDeleting(null);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't delete the plan."));
    } finally {
      setSaving(false);
    }
  };

  const isNew = editing === "new";

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <PageHeader
        title="Subscription plans"
        description="Create, price and publish Premium plans. Changes apply immediately; existing subscribers keep what they paid for."
        actions={
          <Button onClick={() => openEditor("new")}>
            <Plus /> New plan
          </Button>
        }
      />

      <DataState
        loading={loading}
        error={error}
        isEmpty={plans.length === 0}
        onRetry={() => void load()}
        emptyTitle="No plans yet"
        emptyDescription="Create your first Premium plan to start accepting subscriptions."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {plans.map((plan) => (
            <Card key={plan.id} className="flex flex-col gap-4 p-5">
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
                <Button size="sm" variant="outline" onClick={() => openEditor(plan)}>
                  <Pencil /> Edit
                </Button>
                <Button size="sm" variant="outline" onClick={() => void toggleActive(plan)}>
                  <Archive /> {plan.isActive ? "Hide" : "Publish"}
                </Button>
                <Button size="sm" variant="ghost" className="ml-auto text-destructive" onClick={() => setDeleting(plan)} aria-label="Delete plan">
                  <Trash2 />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </DataState>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && !saving && setEditing(null)}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{isNew ? "New plan" : `Edit ${form.name || "plan"}`}</DialogTitle>
            <DialogDescription>Members see the name, price, description and features on the Premium page.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="plan-name">Name</Label>
              <Input id="plan-name" value={form.name} onChange={(event) => set("name", event.target.value)} placeholder="Premium Quarterly" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="plan-code">Code</Label>
              <Input
                id="plan-code"
                value={form.code}
                onChange={(event) => set("code", event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                placeholder="quarterly"
              />
              <p className="text-xs text-muted-foreground">Lowercase id; locked once someone buys it.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="plan-price">Price</Label>
              <Input id="plan-price" type="number" min={1} inputMode="decimal" value={form.price} onChange={(event) => set("price", event.target.value)} placeholder="499" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="plan-duration">Duration (days)</Label>
              <div className="flex flex-wrap gap-2">
                <Input
                  id="plan-duration"
                  type="number"
                  min={1}
                  className="w-28"
                  value={form.durationDays}
                  onChange={(event) => set("durationDays", event.target.value)}
                />
                {DURATION_PRESETS.map((preset) => (
                  <Button
                    key={preset.days}
                    type="button"
                    size="sm"
                    variant={Number(form.durationDays) === preset.days ? "default" : "outline"}
                    onClick={() => set("durationDays", String(preset.days))}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="plan-description">Short description</Label>
              <Input
                id="plan-description"
                value={form.description}
                maxLength={240}
                onChange={(event) => set("description", event.target.value)}
                placeholder="Best value for growing founders"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="plan-features">Features (one per line)</Label>
              <Textarea
                id="plan-features"
                rows={4}
                value={form.features}
                onChange={(event) => set("features", event.target.value)}
                placeholder={"Unlimited investor connections\nPremium badge"}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="plan-order">Display order</Label>
              <Input id="plan-order" type="number" value={form.sortOrder} onChange={(event) => set("sortOrder", event.target.value)} />
            </div>
            <div className="flex flex-col justify-end gap-3">
              <label className="flex items-center justify-between gap-3 text-sm">
                Live for members <Switch checked={form.isActive} onCheckedChange={(value) => set("isActive", value)} />
              </label>
              <label className="flex items-center justify-between gap-3 text-sm">
                Highlight as best value <Switch checked={form.isFeatured} onCheckedChange={(value) => set("isFeatured", value)} />
              </label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={() => void save()} disabled={saving}>
              {isNew ? "Create plan" : "Save changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name}?`}
        description="Plans that already have subscribers are archived (hidden) instead, so their billing history stays intact."
        confirmLabel="Delete plan"
        destructive
        loading={saving}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
};

export default PlanManagement;
