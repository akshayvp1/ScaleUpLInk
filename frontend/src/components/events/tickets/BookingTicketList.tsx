import { Armchair } from "lucide-react";
import { Badge } from "../../ui/badge";
import type { BookingTicket } from "../../../services/stripe/stripeService";
import { formatRupees } from "../money";

interface BookingTicketListProps {
  tickets: BookingTicket[];
  qrDataUrls: Record<string, string>;
}

/** One row per booked seat with its QR code, category, id, price and status. */
export function BookingTicketList({ tickets, qrDataUrls }: BookingTicketListProps) {
  return (
    <>
      <h3 className="mb-3 text-sm font-semibold text-foreground">Tickets ({tickets.length})</h3>
      <div className="mb-6 space-y-4">
        {tickets.map((ticket) => (
          <div
            key={ticket.uniqueId}
            className="flex flex-col items-center gap-4 rounded-xl border border-border bg-muted/40 p-4 sm:flex-row sm:items-stretch"
          >
            <div className="shrink-0 rounded-lg border border-border bg-card p-2">
              {qrDataUrls[ticket.uniqueId] ? (
                <img src={qrDataUrls[ticket.uniqueId]} alt={`QR code for seat ${ticket.seatLabel}`} className="h-24 w-24" />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center text-xs text-muted-foreground">Generating…</div>
              )}
            </div>

            <div className="flex flex-1 flex-col justify-center">
              <div className="mb-1 flex items-center gap-2">
                <Armchair className="h-4 w-4 text-primary" />
                <span className="font-semibold text-foreground">Seat {ticket.seatLabel}</span>
              </div>
              <div className="mb-1 text-sm text-muted-foreground">{ticket.category}</div>
              <div className="text-xs text-muted-foreground">Ticket ID: {ticket.uniqueId}</div>
            </div>

            <div className="flex items-center justify-center gap-1 sm:flex-col sm:items-end">
              <span className="font-semibold text-foreground">{formatRupees(ticket.price)}</span>
              <Badge className="border-success/20 bg-success/10 text-xs text-success">{ticket.status}</Badge>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export default BookingTicketList;
