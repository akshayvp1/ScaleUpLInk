import type { PlanPayload, SubscriptionPlan } from "../../../services/admin/adminService";

export const EMPTY_FORM = {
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
export type PlanForm = typeof EMPTY_FORM;

export const DURATION_PRESETS = [
  { label: "1 month", days: 30 },
  { label: "3 months", days: 90 },
  { label: "6 months", days: 180 },
  { label: "1 year", days: 365 },
];

export const toForm = (plan: SubscriptionPlan): PlanForm => ({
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

export const toPayload = (form: PlanForm): PlanPayload => ({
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
