import type { StatusTone } from "../shared/AdminUI";
import type { AdminEvent, AdminEventStatus } from "../../../services/admin/adminService";
import { formatCurrency } from "../../../lib/format";

export const STATUS_META: Record<AdminEventStatus, { label: string; tone: StatusTone }> = {
  pending: { label: "Pending review", tone: "warning" },
  approve: { label: "Approved", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
  cancelled: { label: "Cancelled", tone: "neutral" },
  completed: { label: "Completed", tone: "info" },
};

export const TABS: Array<{ value: string; label: string }> = [
  { value: "pending", label: "Pending" },
  { value: "approve", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "completed", label: "Completed" },
  { value: "all", label: "All" },
];

export const MIN_REASON_LENGTH = 5;

export const priceRange = (event: AdminEvent) => {
  if (!event.tickets?.length) return "Free";
  const prices = event.tickets.map((ticket) => ticket.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  if (max === 0) return "Free";
  return min === max ? formatCurrency(min) : `${formatCurrency(min)} – ${formatCurrency(max)}`;
};

export const hasEnded = (event: AdminEvent) => {
  const end = new Date(event.endingDate);
  const match = /^(\d{1,2}):(\d{2})/.exec(event.endingTime ?? "");
  if (match) end.setHours(Number(match[1]), Number(match[2]), 0, 0);
  else end.setHours(23, 59, 59, 999);
  return end.getTime() < Date.now();
};
