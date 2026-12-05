import { Button } from "../../ui/button";
import { Label } from "../../ui/label";
import { Textarea } from "../../ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../ui/dialog";
import type { AdminEvent } from "../../../services/admin/adminService";
import { MIN_REASON_LENGTH } from "./eventMeta";

interface RejectEventDialogProps {
  rejecting: AdminEvent | null;
  reason: string;
  onReasonChange: (reason: string) => void;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/** Asks for a rejection reason the host will see. */
export function RejectEventDialog({ rejecting, reason, onReasonChange, busy, onCancel, onConfirm }: RejectEventDialogProps) {
  return (
    <Dialog open={rejecting !== null} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reject “{rejecting?.eventTitle}”?</DialogTitle>
          <DialogDescription>The host will see this reason on their Hosting tab, so keep it clear and actionable.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="reject-reason">Reason</Label>
          <Textarea
            id="reject-reason"
            value={reason}
            onChange={(event) => onReasonChange(event.target.value)}
            placeholder="e.g. The banner image is missing venue details."
            maxLength={500}
            rows={4}
          />
          <p className="text-right text-xs text-muted-foreground">{reason.length}/500</p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={onConfirm} disabled={reason.trim().length < MIN_REASON_LENGTH || busy}>
            Reject event
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
