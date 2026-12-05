import type { MouseEvent } from "react";
import { format } from "date-fns";
import { Calendar, Clock, MapPin, Share2, Ticket, Users } from "lucide-react";
import toast from "react-hot-toast";
import { Card } from "../../ui/card";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { cn } from "../../../lib/utils";
import type { EventStatus } from "../../../services/event/eventService";
import type { EventProps } from "./eventProps";

const STATUS_BADGE: Record<EventStatus, { label: string; className: string }> = {
  pending: { label: "In review", className: "bg-amber-500 text-white" },
  approve: { label: "Live", className: "bg-emerald-600 text-white" },
  rejected: { label: "Rejected", className: "bg-destructive text-white" },
  cancelled: { label: "Cancelled", className: "bg-muted-foreground text-white" },
  completed: { label: "Ended", className: "bg-slate-700 text-white" },
};

export function EventCardSkeleton() {
  return <Card className="h-80 animate-pulse rounded-2xl border-0 bg-muted" />;
}

interface EventGridCardProps {
  event: EventProps;
  showStatus: boolean;
  onOpen: (id: string) => void;
}

/** Banner card for the events grid; opens the details modal on click. */
export function EventGridCard({ event, showStatus, onOpen }: EventGridCardProps) {
  const { id, status } = event;
  const minPrice = event.tickets.length ? Math.min(...event.tickets.map((ticket) => ticket.price)) : 0;
  const ended = status === "completed";
  const badge = status ? STATUS_BADGE[status] : null;

  const share = async (clickEvent: MouseEvent) => {
    clickEvent.stopPropagation();
    if (!id) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/events?eventId=${encodeURIComponent(id)}`);
      toast.success("Event link copied");
    } catch {
      toast.error("Couldn't copy the link");
    }
  };

  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={() => id && onOpen(id)}
      onKeyDown={(keyEvent) => keyEvent.key === "Enter" && id && onOpen(id)}
      className="group relative h-80 cursor-pointer overflow-hidden rounded-2xl border border-border/60 p-0 shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:shadow-float focus-visible:ring-2 focus-visible:ring-primary"
    >
      <div
        className={cn(
          "absolute inset-0 bg-muted bg-cover bg-center transition-transform duration-700 group-hover:scale-105",
          ended && "grayscale",
        )}
        style={event.mainBanner ? { backgroundImage: `url(${event.mainBanner})` } : undefined}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-black/10" />

      <div className="absolute left-4 top-4 z-10 flex size-14 flex-col items-center justify-center rounded-xl bg-card shadow-lg">
        <span className="text-[11px] font-semibold uppercase text-muted-foreground">{format(event.startDate, "MMM")}</span>
        <span className="text-xl font-bold leading-none">{format(event.startDate, "d")}</span>
      </div>

      <div className="absolute right-4 top-4 z-10 flex flex-col items-end gap-1.5">
        {showStatus && badge && <Badge className={cn("shadow-md", badge.className)}>{badge.label}</Badge>}
        <Badge variant="secondary" className="bg-card text-foreground shadow-md">
          {event.eventType}
        </Badge>
        <Badge variant="outline" className="gap-1 bg-card text-foreground shadow-md">
          <Ticket className="size-3" /> {minPrice > 0 ? `From ₹${minPrice}` : "Free"}
        </Badge>
        {event.ageRestriction && <Badge variant="destructive">18+</Badge>}
      </div>

      <div className="absolute inset-x-0 bottom-0 z-10 space-y-2 p-4 text-white">
        <h3 className="line-clamp-1 text-lg font-bold">{event.eventTitle}</h3>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-white/85">
          <span className="flex items-center gap-1">
            <Calendar className="size-3.5" /> {format(event.startDate, "EEE, MMM d, yyyy")}
          </span>
          {event.startTime && (
            <span className="flex items-center gap-1">
              <Clock className="size-3.5" /> {event.startTime}
            </span>
          )}
          <span className="flex min-w-0 items-center gap-1">
            <MapPin className="size-3.5 shrink-0" />
            <span className="truncate">{[event.venueName, event.city].filter(Boolean).join(", ")}</span>
          </span>
          <span className="flex items-center gap-1">
            <Users className="size-3.5" /> {event.attendees} attending
          </span>
        </div>

        {showStatus && status === "rejected" && event.rejectionReason && (
          <p className="line-clamp-2 rounded-lg bg-destructive/80 px-2 py-1 text-xs">Reason: {event.rejectionReason}</p>
        )}
        {showStatus && status === "pending" && (
          <p className="text-xs text-amber-200">Waiting for admin approval before it goes live.</p>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 border-none bg-card/90 text-foreground hover:bg-card"
            onClick={share}
            aria-label="Copy event link"
            disabled={status !== "approve" && status !== "completed"}
          >
            <Share2 />
          </Button>
          <Button type="button" size="sm" className="h-8 px-4">
            {ended ? "View recap" : "View details"}
          </Button>
        </div>
      </div>
    </Card>
  );
}

export default EventGridCard;
