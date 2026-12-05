import { format } from "date-fns";
import { Globe, Lock, X } from "lucide-react";
import ProfileLink from "../../common/ProfileLink";
import { UserAvatar } from "../../common/UserAvatar";
import { userIdOf } from "../../../lib/profilePath";
import { Badge } from "../../ui/badge";
import { EventMetaLine } from "../EventMetaLine";
import type { EventModalEvent } from "./eventModalUtils";

const OVERLAY_BADGE = "bg-card/20 text-white border-none backdrop-blur-sm px-3 py-1 text-xs w-fit";

/** Left half of the event modal: banner, date tile, badges, meta line and host. */
export function EventHero({ event, onClose }: { event: EventModalEvent; onClose: () => void }) {
  const start = new Date(event.startDate);

  return (
    <div className="relative h-72 bg-gradient-to-br from-primary to-primary md:h-auto md:w-2/5">
      <button
        className="absolute right-3 top-3 z-20 rounded-full bg-black/30 p-1.5 text-white backdrop-blur transition-colors hover:bg-black/50"
        onClick={onClose}
        aria-label="Close dialog"
      >
        <X className="h-4 w-4 text-white" />
      </button>

      <div className="absolute inset-0">
        <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/80 via-black/40 to-black/20" />
        <img src={event.mainBanner || "/api/placeholder/800/1200"} alt={event.eventTitle} className="h-full w-full object-cover" />
      </div>

      <div className="absolute left-6 top-6 z-20 flex items-center gap-3">
        <div className="overflow-hidden rounded-xl bg-card shadow-lg ring-1 ring-black/5">
          <div className="bg-destructive px-3 py-1 text-center text-xs font-medium text-white">
            {format(start, "MMM").toUpperCase()}
          </div>
          <div className="px-3 py-2 text-center">
            <div className="text-2xl font-bold">{format(start, "d")}</div>
            <div className="text-xs uppercase text-muted-foreground">{format(start, "EEE")}</div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Badge className={OVERLAY_BADGE}>{event.eventType}</Badge>
          <Badge className={`${OVERLAY_BADGE} flex items-center gap-1`}>
            {event.eventVisibility === "Private" ? <Lock className="h-3 w-3" /> : <Globe className="h-3 w-3" />}
            {event.eventVisibility}
          </Badge>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 z-10 p-6 text-white">
        <h1 className="mb-3 text-2xl font-bold [font-family:var(--font-display)] md:text-3xl">{event.eventTitle}</h1>

        <EventMetaLine
          variant="overlay"
          startDate={event.startDate}
          endingDate={event.endingDate}
          startTime={event.startTime}
          endingTime={event.endingTime}
          venueName={event.venueName}
          city={event.city}
        />

        <ProfileLink
          userId={userIdOf(event.user_id)}
          name={event.userName}
          onNavigate={onClose}
          className="mt-4 flex w-fit items-center gap-2 hover:no-underline [&:hover_.host-name]:underline"
        >
          <UserAvatar name={event.userName} src={event.userImage} className="size-8 border-2 border-white/30" />
          <span>
            <span className="block text-xs text-white/70">Organized by</span>
            <span className="host-name block text-sm font-medium">{event.userName || "Event Host"}</span>
          </span>
        </ProfileLink>
      </div>
    </div>
  );
}

export default EventHero;
