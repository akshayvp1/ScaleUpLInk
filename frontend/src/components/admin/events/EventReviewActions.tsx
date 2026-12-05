import { Check, X } from "lucide-react";

import { Button } from "../../ui/button";
import type { AdminEvent } from "../../../services/admin/adminService";
import { hasEnded } from "./eventMeta";

interface EventReviewActionsProps {
  event: AdminEvent;
  /** Stretch buttons on mobile (used in the details dialog footer). */
  full?: boolean;
  busy: boolean;
  onReject: (event: AdminEvent) => void;
  onApprove: (event: AdminEvent) => void;
}

/** Approve / Reject buttons, shown only when the transition is allowed. */
export function EventReviewActions({ event, full = false, busy, onReject, onApprove }: EventReviewActionsProps) {
  const canApprove = (event.eventStatus === "pending" || event.eventStatus === "rejected") && !hasEnded(event);
  const canReject = event.eventStatus === "pending" || event.eventStatus === "approve";
  const className = full ? "flex-1 sm:flex-none" : undefined;
  return (
    <>
      {canReject && (
        <Button size="sm" variant="outline" className={className} onClick={() => onReject(event)} disabled={busy}>
          <X /> Reject
        </Button>
      )}
      {canApprove && (
        <Button size="sm" className={className} onClick={() => onApprove(event)} disabled={busy}>
          <Check /> Approve
        </Button>
      )}
    </>
  );
}
