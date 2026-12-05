// src/pages/PaymentDetails.tsx
import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowLeft, Download } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { SuccessToast } from "../../components/ui/toast";
import { EventMetaLine } from "../events/EventMetaLine";
import { PriceSummary, type PriceLine } from "../events/PriceSummary";
import { BookingTicketList } from "../events/tickets/BookingTicketList";
import { BookingLoadError, BookingLoading } from "../events/tickets/BookingStatusScreens";
import { useBookingDetails } from "../events/tickets/useBookingDetails";

const PaymentDetails: React.FC = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();
  const [showToast, setShowToast] = useState<boolean>(true);
  const { booking, qrDataUrls, isLoading, error, isDownloading, qrReady, download } = useBookingDetails(bookingId);
  const goHome = () => navigate("/");

  if (isLoading) return <BookingLoading />;
  if (error || !booking) return <BookingLoadError message={error} onHome={goHome} />;

  const { event } = booking;
  const subtotal = booking.tickets.reduce((sum, t) => sum + t.price, 0);
  const discount = booking.discount ?? 0;
  const priceLines: PriceLine[] = [{ label: "Subtotal", amount: subtotal }];
  if (discount > 0) {
    priceLines.push({
      label: `Discount${booking.coupon ? ` (${booking.coupon})` : ""}`,
      amount: discount,
      negative: true,
      className: "text-destructive",
    });
  }

  return (
    <>
      <SuccessToast message="Payment successful — your tickets are ready." show={showToast} onClose={() => setShowToast(false)} />
      <div className="mx-auto w-full max-w-4xl bg-background p-4 md:p-6">
        <Button onClick={goHome} variant="ghost" className="group mb-4 rounded-xl text-foreground hover:bg-primary/10">
          <ArrowLeft className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1" />
          Back to Home
        </Button>

        <Card className="w-full overflow-hidden rounded-2xl border-border/70 shadow-soft">
          <div className="h-1.5 w-full bg-primary" />
          <CardContent className="p-5 md:p-8">
            <div className="mb-8 text-center">
              {event.mainBanner && (
                <img src={event.mainBanner} alt={event.eventTitle} className="mb-6 h-48 w-full rounded-xl object-cover shadow-sm md:h-56" />
              )}
              <h2 className="mb-2 text-2xl font-bold text-foreground [font-family:var(--font-display)] md:text-3xl">
                {event.eventTitle}
              </h2>
              <p className="text-muted-foreground">Your tickets are confirmed</p>
              <p className="mt-1 text-xs text-muted-foreground">Booking ID: {booking.bookingId}</p>
              <Badge className="mt-2 border-success/20 bg-success/10 text-success">{booking.paymentStatus}</Badge>
            </div>

            <p className="mb-6 text-center text-sm text-muted-foreground">{event.eventDescription}</p>

            <EventMetaLine
              className="mb-8"
              startDate={event.startDate}
              startTime={event.startTime}
              endingTime={event.endingTime}
              venueName={event.venueName}
              city={event.city}
            />

            {event.venueAddress && <p className="mb-6 text-center text-xs text-muted-foreground">{event.venueAddress}</p>}

            {event.ageRestriction && (
              <div className="mb-6 flex items-center rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm text-primary">
                <AlertCircle className="mr-2 h-4 w-4 shrink-0" />
                <span>This event has age restrictions. ID may be required at the venue.</span>
              </div>
            )}

            <BookingTicketList tickets={booking.tickets} qrDataUrls={qrDataUrls} />

            <PriceSummary
              className="mb-6 space-y-2"
              separatorClassName="my-2 bg-border"
              lines={priceLines}
              totalLabel="Total Paid"
              total={booking.totalAmount}
            />

            <Button
              onClick={download}
              disabled={isDownloading || !qrReady}
              className="w-full rounded-xl py-6 font-semibold shadow-sm"
              size="lg"
            >
              <Download className="mr-2 h-5 w-5" />
              {isDownloading ? "Preparing your ticket…" : qrReady ? "Download Ticket" : "Generating QR codes…"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default PaymentDetails;
