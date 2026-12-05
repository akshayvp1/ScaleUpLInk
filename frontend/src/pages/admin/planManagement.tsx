import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import toast from "react-hot-toast";

import { Button } from "../../components/ui/button";
import { PageHeader } from "../../components/common/PageHeader";
import { ConfirmDialog } from "../../components/common/ConfirmDialog";
import { DataState } from "../../components/admin/shared/AdminUI";
import { PlanCard } from "../../components/admin/plans/PlanCard";
import { PlanEditorDialog } from "../../components/admin/plans/PlanEditorDialog";
import { EMPTY_FORM, toForm, toPayload, type PlanForm } from "../../components/admin/plans/planForm";
import { platformAdminService, type SubscriptionPlan } from "../../services/admin/adminService";
import { getErrorMessage } from "../../lib/apiError";
import { emitAppEvent } from "../../lib/appEvents";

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
            <PlanCard
              key={plan.id}
              plan={plan}
              onEdit={openEditor}
              onToggleActive={(item) => void toggleActive(item)}
              onDelete={setDeleting}
            />
          ))}
        </div>
      </DataState>

      <PlanEditorDialog
        open={editing !== null}
        isNew={isNew}
        form={form}
        set={set}
        saving={saving}
        onClose={() => setEditing(null)}
        onSave={() => void save()}
      />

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
