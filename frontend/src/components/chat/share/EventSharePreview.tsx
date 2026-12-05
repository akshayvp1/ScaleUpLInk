import { Calendar } from "lucide-react";
import { EventMeta } from "../message/EventMeta";
import { eventDateLabel } from "../message/messageFormat";
import type { ShareEventSummary } from "./shareEventToChat";

/** Summary of the event being shared, shown at the top of the share dialog. */
export function EventSharePreview({ event }: { event: ShareEventSummary }) {
  return (
    <div className="shrink-0 border-b border-border bg-muted/20 px-5 py-3">
      <div className="flex items-center gap-3">
        {event.image ? (
          <img src={event.image} alt="" className="h-14 w-20 shrink-0 rounded-lg object-cover" />
        ) : (
          <span className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <Calendar className="h-5 w-5" />
          </span>
        )}
        <div className="min-w-0">
          <p className="line-clamp-2 text-sm font-semibold text-foreground">{event.title}</p>
          <EventMeta
            dateLabel={eventDateLabel(event.startDate)}
            startTime={event.startTime}
            place={[event.venue, event.city].filter(Boolean).join(", ")}
            className="mt-1 text-muted-foreground"
          />
        </div>
      </div>
    </div>
  );
}
