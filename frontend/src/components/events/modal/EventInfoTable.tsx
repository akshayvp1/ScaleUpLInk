import type { ReactNode } from "react";
import { Calendar, Globe, History, Info, Lock, MapPin, ShieldAlert, Tag, Users } from "lucide-react";
import { formatMetaDate, type EventModalEvent } from "./eventModalUtils";

interface StatsProps {
  event: EventModalEvent;
  capacityLabel: string | number;
  priceLabel: string;
}

const VisibilityIcon = ({ event, className }: { event: EventModalEvent; className: string }) =>
  event.eventVisibility === "Private" ? <Lock className={className} /> : <Globe className={className} />;

const Stat = ({ icon, label, value }: { icon: ReactNode; label: string; value: ReactNode }) => (
  <div className="flex items-center gap-2">
    {icon}
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-medium">{value}</div>
    </div>
  </div>
);

/** Four headline numbers at the top of the details tab. */
export function EventStatsGrid({ event, capacityLabel, priceLabel }: StatsProps) {
  const icon = "h-5 w-5 shrink-0 text-primary";
  return (
    <div className="grid grid-cols-2 gap-4 rounded-xl border border-primary/10 bg-primary/5 p-4 sm:grid-cols-4">
      <Stat icon={<Users className={icon} />} label="Attending" value={event.attendees ?? 0} />
      <Stat icon={<Users className={icon} />} label="Seats left" value={capacityLabel} />
      <Stat icon={<Info className={icon} />} label="Price" value={priceLabel} />
      <Stat icon={<VisibilityIcon event={event} className={icon} />} label="Visibility" value={event.eventVisibility} />
    </div>
  );
}

const Row = ({ icon, label, children, valueClassName = "" }: { icon: ReactNode; label: string; children: ReactNode; valueClassName?: string }) => (
  <div className="flex justify-between px-4 py-3">
    <span className="flex items-center gap-2 text-muted-foreground">
      {icon} {label}
    </span>
    <span className={`font-medium text-foreground ${valueClassName}`}>{children}</span>
  </div>
);

/** "Additional Information" key/value table. */
export function EventInfoTable({ event, capacityLabel }: { event: EventModalEvent; capacityLabel: string | number }) {
  const listedOn = formatMetaDate(event.createdAt);
  const lastUpdated = formatMetaDate(event.updatedAt);
  const icon = "h-4 w-4";

  return (
    <div>
      <h3 className="mb-3 text-lg font-semibold">Additional Information</h3>
      <div className="divide-y divide-border overflow-hidden rounded-xl border border-border text-sm">
        <Row icon={<Tag className={icon} />} label="Event Type">{event.eventType}</Row>
        <Row icon={<VisibilityIcon event={event} className={icon} />} label="Visibility">{event.eventVisibility}</Row>
        <Row icon={<ShieldAlert className={icon} />} label="Age Restriction">
          {event.ageRestriction ? "18+ only" : "All ages welcome"}
        </Row>
        <Row icon={<Users className={icon} />} label="Total Capacity">{capacityLabel}</Row>
        <Row icon={<Users className={icon} />} label="Current Attendees">{event.attendees ?? 0}</Row>
        <Row icon={<MapPin className={icon} />} label="Full Address" valueClassName="max-w-[60%] text-right">
          {event.venueAddress || `${event.venueName}, ${event.city}`}
        </Row>
        {listedOn && <Row icon={<Calendar className={icon} />} label="Listed On">{listedOn}</Row>}
        {lastUpdated && <Row icon={<History className={icon} />} label="Last Updated">{lastUpdated}</Row>}
      </div>
    </div>
  );
}
