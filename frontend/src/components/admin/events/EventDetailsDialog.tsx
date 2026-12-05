import type { ReactNode } from "react";
import { Ticket } from "lucide-react";

import { Badge } from "../../ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../ui/dialog";
import { StatusBadge } from "../shared/AdminUI";
import type { AdminEvent } from "../../../services/admin/adminService";
import { formatCurrency, formatDate } from "../../../lib/format";
import { priceRange, STATUS_META } from "./eventMeta";

interface EventDetailsDialogProps {
  viewing: AdminEvent | null;
  onClose: () => void;
  /** Review buttons for the event being viewed. */
  actions: ReactNode;
}

/** Full event details for review. */
export function EventDetailsDialog({ viewing, onClose, actions }: EventDetailsDialogProps) {
  return (
    <Dialog open={viewing !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        {viewing && (
          <>
            <DialogHeader>
              <DialogTitle>{viewing.eventTitle}</DialogTitle>
              <DialogDescription>
                Submitted {formatDate(viewing.createdAt, true)} by {viewing.user_id?.name ?? "unknown host"}
              </DialogDescription>
            </DialogHeader>
            {viewing.mainBanner && <img src={viewing.mainBanner} alt="" className="aspect-[16/9] w-full rounded-lg object-cover" />}
            <div className="flex flex-wrap gap-2">
              <StatusBadge tone={STATUS_META[viewing.eventStatus]?.tone ?? "neutral"}>
                {STATUS_META[viewing.eventStatus]?.label ?? viewing.eventStatus}
              </StatusBadge>
              <Badge variant="secondary">{viewing.eventType}</Badge>
              <Badge variant="secondary">{viewing.eventVisibility}</Badge>
              {viewing.ageRestriction && <Badge variant="destructive">18+</Badge>}
            </div>
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Starts</dt>
                <dd className="font-medium">
                  {formatDate(viewing.startDate)} · {viewing.startTime}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Ends</dt>
                <dd className="font-medium">
                  {formatDate(viewing.endingDate)}
                  {viewing.endingTime ? ` · ${viewing.endingTime}` : ""}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-muted-foreground">Venue</dt>
                <dd className="font-medium">{viewing.venueAddress || `${viewing.venueName}, ${viewing.city}`}</dd>
              </div>
            </dl>
            <div>
              <p className="mb-1 text-sm text-muted-foreground">Description</p>
              <p className="whitespace-pre-line text-sm">{viewing.eventDescription}</p>
            </div>
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                <Ticket className="size-4" /> Tickets · {priceRange(viewing)}
              </p>
              <div className="divide-y divide-border rounded-lg border">
                {viewing.tickets.map((ticket) => (
                  <div key={ticket.type} className="flex justify-between px-3 py-2 text-sm">
                    <span>{ticket.type}</span>
                    <span className="text-muted-foreground">
                      {ticket.price > 0 ? formatCurrency(ticket.price) : "Free"} · {ticket.quantity} seats
                    </span>
                  </div>
                ))}
              </div>
            </div>
            {viewing.eventStatus === "rejected" && viewing.rejectionReason && (
              <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">Rejection reason: {viewing.rejectionReason}</p>
            )}
            <DialogFooter className="flex-row gap-2">{actions}</DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
