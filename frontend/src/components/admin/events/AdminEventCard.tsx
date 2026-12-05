import type { ReactNode } from "react";
import { Calendar, Eye, MapPin } from "lucide-react";

import { Card } from "../../ui/card";
import { Button } from "../../ui/button";
import { UserAvatar } from "../../common/UserAvatar";
import { StatusBadge } from "../shared/AdminUI";
import type { AdminEvent } from "../../../services/admin/adminService";
import { formatDate } from "../../../lib/format";
import { hasEnded, STATUS_META } from "./eventMeta";

interface AdminEventCardProps {
  event: AdminEvent;
  onView: (event: AdminEvent) => void;
  /** Review buttons for this event. */
  actions: ReactNode;
}

/** Grid card for an event in the admin review queue. */
export function AdminEventCard({ event, onView, actions }: AdminEventCardProps) {
  const meta = STATUS_META[event.eventStatus] ?? STATUS_META.pending;
  const ended = hasEnded(event);
  return (
    <Card className="flex flex-col overflow-hidden p-0">
      <button type="button" className="relative aspect-[16/9] w-full bg-muted text-left" onClick={() => onView(event)}>
        {event.mainBanner && <img src={event.mainBanner} alt="" className="size-full object-cover" loading="lazy" />}
        <div className="absolute left-3 top-3 flex gap-1.5">
          <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
          {ended && event.eventStatus !== "completed" && <StatusBadge tone="neutral">Date passed</StatusBadge>}
        </div>
      </button>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <h3 className="line-clamp-1 font-semibold">{event.eventTitle}</h3>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Calendar className="size-3.5" /> {formatDate(event.startDate)} · {event.startTime}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="size-3.5" />
            <span className="truncate">
              {event.venueName}, {event.city}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <UserAvatar name={event.user_id?.name} src={event.user_id?.profileImage} className="size-7" />
          <span className="truncate text-sm">{event.user_id?.name ?? "Unknown host"}</span>
        </div>
        {event.eventStatus === "rejected" && event.rejectionReason && (
          <p className="line-clamp-2 rounded-md bg-destructive/10 px-2 py-1 text-xs text-destructive">{event.rejectionReason}</p>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
          <Button size="sm" variant="ghost" onClick={() => onView(event)}>
            <Eye /> Details
          </Button>
          <div className="ml-auto flex gap-2">{actions}</div>
        </div>
      </div>
    </Card>
  );
}
