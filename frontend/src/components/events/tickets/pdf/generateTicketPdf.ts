import jsPDF from "jspdf";
import { format } from "date-fns";
import type { FullBookingDetails } from "../../../../services/stripe/stripeService";
import { drawTicket } from "./drawTicket";
import { loadImageCover } from "./loadImageCover";
import { MAIN_W, TICKET_H, TICKET_THEMES, TICKET_W } from "./ticketLayout";

/** Builds one PDF page per ticket and downloads it as ticket-<bookingId>.pdf. */
export const generateTicketPDF = async (booking: FullBookingDetails, qrDataUrls: Record<string, string>) => {
  const { event } = booking;

  // Load & crop the event image once and reuse it on every page. A missing or
  // CORS-blocked image just means the ticket is drawn without a photo.
  let eventImageDataUrl: string | undefined;
  if (event.mainBanner) {
    eventImageDataUrl = await loadImageCover(event.mainBanner, MAIN_W, TICKET_H).catch(() => undefined);
  }

  const doc = new jsPDF({ unit: "mm", format: [TICKET_W, TICKET_H], orientation: "landscape" });

  const startDateLine = format(new Date(event.startDate), "dd MMM yyyy");
  const endDateLine = event.endingDate ? format(new Date(event.endingDate), "dd MMM yyyy") : null;
  const venueLine = event.venueAddress
    ? `${event.venueName}, ${event.city} — ${event.venueAddress}`
    : `${event.venueName}, ${event.city}`;

  booking.tickets.forEach((ticket, index) => {
    if (index > 0) doc.addPage([TICKET_W, TICKET_H], "landscape");
    drawTicket(doc, {
      eventTitle: event.eventTitle,
      venueLine,
      startDateLine,
      startTimeLine: event.startTime,
      endDateLine,
      endTimeLine: event.endingTime,
      ticket,
      qrDataUrl: qrDataUrls[ticket.uniqueId],
      eventImageDataUrl,
      bookingId: booking.bookingId,
      theme: TICKET_THEMES[index % TICKET_THEMES.length],
    });
  });

  doc.save(`ticket-${booking.bookingId}.pdf`);
};
