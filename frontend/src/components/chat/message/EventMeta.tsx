import { Calendar, MapPin } from "lucide-react";

interface EventMetaProps {
  dateLabel: string;
  startTime?: string;
  place: string;
  className: string;
}

/** Date/time and venue line under an event title. */
export function EventMeta({ dateLabel, startTime, place, className }: EventMetaProps) {
  return (
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] ${className}`}>
      {dateLabel && (
        <span className="inline-flex items-center gap-1">
          <Calendar className="h-3 w-3" />
          {dateLabel}
          {startTime ? ` · ${startTime}` : ""}
        </span>
      )}
      {place && (
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3 w-3" />
          {place}
        </span>
      )}
    </div>
  );
}
