import SeatMap from "../../seats/SeatMap";
import type { Seat } from "../../../services/seat/seatServics";
import { resolveSeatRows, type EventModalEvent } from "./eventModalUtils";

interface EventSeatsTabProps {
  event: EventModalEvent;
  bookingBlockedReason: string | null;
  seats: Seat[];
  isLoadingSeats: boolean;
  isHolding: boolean;
  viewerId: string | null;
  onContinue: (selected: Seat[]) => void;
  onRefreshSeats: () => void;
}

const EMPTY_BOX = "rounded-xl border border-dashed border-border bg-muted/30 p-8 text-center text-sm text-muted-foreground";

/** Seat map, or the reason booking is unavailable. */
export function EventSeatsTab({
  event,
  bookingBlockedReason,
  seats,
  isLoadingSeats,
  isHolding,
  viewerId,
  onContinue,
  onRefreshSeats,
}: EventSeatsTabProps) {
  if (bookingBlockedReason) {
    return (
      <div className={EMPTY_BOX}>
        <p className="font-medium text-foreground">Booking unavailable</p>
        <p className="mt-1">{bookingBlockedReason}</p>
        {event.status === "rejected" && event.rejectionReason && (
          <p className="mt-3 text-destructive">Reason: {event.rejectionReason}</p>
        )}
      </div>
    );
  }

  if (isLoadingSeats) {
    return (
      <div className="flex h-full items-center justify-center py-16 text-sm text-muted-foreground">Loading seat map…</div>
    );
  }

  if (seats.length === 0) {
    return <div className={EMPTY_BOX}>No seat map has been set up for this event yet.</div>;
  }

  return (
    <SeatMap
      key={event.id}
      seats={seats}
      rows={resolveSeatRows(event, seats)}
      currentUserId={viewerId}
      isSubmitting={isHolding}
      onContinue={onContinue}
      onRefreshSeats={onRefreshSeats}
    />
  );
}

export default EventSeatsTab;
