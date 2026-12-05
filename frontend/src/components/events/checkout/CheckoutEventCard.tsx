import { AlertCircle, Armchair, User } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../../ui/card";
import { Badge } from "../../ui/badge";
import { EventMetaLine } from "../EventMetaLine";
import type { CheckoutEvent } from "./types";

/** "Event Details" card on the checkout page. */
export function CheckoutEventCard({ event }: { event: CheckoutEvent }) {
  return (
    <Card className="overflow-hidden border-border/70 shadow-soft">
      <div className="h-1 w-full bg-primary" />
      <CardHeader className="border-b border-border bg-card p-4">
        <CardTitle className="flex items-center text-lg font-semibold text-foreground">
          <Armchair className="mr-2 h-5 w-5 text-primary" />
          Event Details
        </CardTitle>
      </CardHeader>
      <CardContent className="p-5">
        <div className="flex flex-col gap-5 md:flex-row">
          <img
            src={event.mainBanner || "/api/placeholder/800/400"}
            alt={event.eventTitle}
            className="h-40 w-full rounded-xl object-cover shadow-sm md:w-40"
          />
          <div className="flex-1">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <h3 className="text-xl font-bold text-foreground">{event.eventTitle}</h3>
              <Badge className="border-primary/20 bg-primary/10 text-primary hover:bg-primary/20">{event.eventType}</Badge>
            </div>
            <p className="mb-3 line-clamp-2 text-sm text-muted-foreground">{event.eventDescription}</p>
            <div className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
              <User className="h-4 w-4 text-primary" />
              <span>Organized by</span>
              <span className="font-semibold text-foreground">{event.userName || "Event Host"}</span>
            </div>

            <EventMetaLine
              className="mt-2"
              itemClassName="rounded-lg"
              startDate={event.startDate}
              startTime={event.startTime}
              endingTime={event.endingTime}
              venueName={event.venueName}
              city={event.city}
            />
          </div>
        </div>

        {event.ageRestriction && (
          <div className="mt-5 flex items-center rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm text-primary">
            <AlertCircle className="mr-2 h-4 w-4 flex-shrink-0" />
            <span>This event has age restrictions. ID may be required at the venue.</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default CheckoutEventCard;
