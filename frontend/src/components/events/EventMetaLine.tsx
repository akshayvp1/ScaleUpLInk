import { format } from "date-fns";
import { Calendar, Clock, MapPin } from "lucide-react";
import { cn } from "../../lib/utils";

export interface EventMetaLineProps {
  startDate: Date | string;
  startTime: string;
  endingTime?: string;
  /** Shown as a range when it falls on another day ("overlay" variant only). */
  endingDate?: Date | string;
  venueName: string;
  city: string;
  /** "cards": three bordered boxes; "overlay": inline white text over a banner. */
  variant?: "cards" | "overlay";
  /** Extra classes for each box in the "cards" variant (e.g. corner radius). */
  itemClassName?: string;
  className?: string;
}

const LONG_DATE = "EEE, MMM dd, yyyy";

const timeRange = (startTime: string, endingTime?: string) =>
  `${startTime}${endingTime ? ` - ${endingTime}` : ""}`;

/** Date, time and venue of an event, shown as boxes or as an inline line. */
export function EventMetaLine({
  startDate,
  startTime,
  endingTime,
  endingDate,
  venueName,
  city,
  variant = "cards",
  itemClassName = "rounded-xl",
  className,
}: EventMetaLineProps) {
  const start = new Date(startDate);

  if (variant === "overlay") {
    const end = endingDate ? new Date(endingDate) : null;
    const isMultiDay = end && format(start, "yyyy-MM-dd") !== format(end, "yyyy-MM-dd");
    return (
      <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/90", className)}>
        <div className="flex items-center gap-1.5">
          <Calendar className="h-4 w-4" />
          <span>
            {format(start, LONG_DATE)}
            {isMultiDay && end && ` – ${format(end, LONG_DATE)}`}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Clock className="h-4 w-4" />
          <span>{timeRange(startTime, endingTime)}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <MapPin className="h-4 w-4" />
          <span>
            {venueName}, {city}
          </span>
        </div>
      </div>
    );
  }

  const box = cn("flex items-center gap-2 border border-border bg-muted/50 p-3 text-foreground", itemClassName);
  return (
    <div className={cn("grid grid-cols-1 gap-3 text-sm md:grid-cols-3", className)}>
      <div className={box}>
        <Calendar className="h-4 w-4 shrink-0 text-primary" />
        <span className="font-medium">{format(start, LONG_DATE)}</span>
      </div>
      <div className={box}>
        <Clock className="h-4 w-4 shrink-0 text-primary" />
        <span className="font-medium">{timeRange(startTime, endingTime)}</span>
      </div>
      <div className={box}>
        <MapPin className="h-4 w-4 shrink-0 text-primary" />
        <span className="truncate font-medium">
          {venueName}, {city}
        </span>
      </div>
    </div>
  );
}

export default EventMetaLine;
