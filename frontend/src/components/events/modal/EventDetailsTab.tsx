import { format } from "date-fns";
import { Image as ImageIcon, MapPin, Navigation, ShieldAlert } from "lucide-react";
import ProfileLink from "../../common/ProfileLink";
import { UserAvatar } from "../../common/UserAvatar";
import { userIdOf } from "../../../lib/profilePath";
import type { Seat } from "../../../services/seat/seatServics";
import { EventInfoTable, EventStatsGrid } from "./EventInfoTable";
import { mapsSearchUrl, seatStats, type EventModalEvent } from "./eventModalUtils";

const FULL_DATE = "EEEE, MMM dd, yyyy";

/** Everything on the "Event Details" tab of the event modal. */
interface EventDetailsTabProps {
  event: EventModalEvent;
  seats: Seat[];
  /** Closes the modal before opening the organizer's profile. */
  onOpenProfile?: () => void;
}

export function EventDetailsTab({ event, seats, onOpenProfile }: EventDetailsTabProps) {
  const { capacityLabel, lowestPrice, isFree } = seatStats(event, seats);

  return (
    <div className="space-y-6">
      <EventStatsGrid event={event} capacityLabel={capacityLabel} priceLabel={isFree ? "Free" : `From ₹${lowestPrice}`} />

      <div>
        <h3 className="mb-3 text-lg font-semibold">About This Event</h3>
        <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
          {event.eventDescription || "No description provided for this event yet."}
        </p>
        {event.ageRestriction && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-warning/20 bg-warning/5 p-3 text-xs text-warning">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>
              <span className="font-medium">Age restricted:</span> This event is 18+. Valid government ID may be required
              at entry.
            </span>
          </div>
        )}
      </div>

      <div>
        <h3 className="mb-3 text-lg font-semibold">Date &amp; Time</h3>
        <div className="space-y-2 rounded-xl border border-border bg-muted/50 p-4 text-sm text-foreground">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Starts</span>
            <span className="font-medium">
              {format(new Date(event.startDate), FULL_DATE)} at {event.startTime}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Ends</span>
            <span className="font-medium">
              {format(new Date(event.endingDate), FULL_DATE)}
              {event.endingTime ? ` at ${event.endingTime}` : ""}
            </span>
          </div>
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-lg font-semibold">Location</h3>
        <div className="relative h-40 overflow-hidden rounded-xl bg-muted">
          <div className="absolute inset-0 flex items-center justify-center">
            <MapPin className="h-8 w-8 text-muted-foreground" />
          </div>
          <div className="absolute bottom-0 left-0 right-0 bg-black/50 p-3 text-white">
            <div className="font-medium">{event.venueName}</div>
            <div className="text-xs">{event.venueAddress || event.city}</div>
          </div>
        </div>
        <a
          href={mapsSearchUrl(event)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary"
        >
          <Navigation className="h-3.5 w-3.5" />
          Get directions
        </a>
      </div>

      <div>
        <h3 className="mb-3 text-lg font-semibold">Organizer</h3>
        <ProfileLink
          userId={userIdOf(event.user_id)}
          name={event.userName}
          onNavigate={onOpenProfile}
          className="flex items-center gap-3 rounded-xl border border-border bg-muted/50 p-4 transition-colors hover:bg-muted hover:no-underline"
        >
          <UserAvatar name={event.userName} src={event.userImage} className="size-10" />
          <span className="min-w-0 flex-1">
            <span className="block font-medium text-foreground">{event.organizer || event.userName || "Event Host"}</span>
            <span className="block text-xs text-muted-foreground">Event Organizer · View profile</span>
          </span>
        </ProfileLink>
      </div>

      {event.promotionalImage && (
        <div>
          <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold">
            <ImageIcon className="h-4 w-4 text-primary" />
            Gallery
          </h3>
          <div className="overflow-hidden rounded-xl border border-border">
            <img src={event.promotionalImage} alt={`${event.eventTitle} promotional`} className="h-48 w-full object-cover" />
          </div>
        </div>
      )}

      <EventInfoTable event={event} capacityLabel={capacityLabel} />
    </div>
  );
}

export default EventDetailsTab;
