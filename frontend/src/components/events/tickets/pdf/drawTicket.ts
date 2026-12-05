import type jsPDF from "jspdf";
import {
  MAIN_W,
  PAD,
  RADIUS,
  SEAM_X,
  STUB_W,
  STUB_X,
  TICKET_H,
  type TicketDrawData,
  type TicketTheme,
} from "./ticketLayout";

const setOpacity = (doc: jsPDF, opacity: number) => {
  const withGState = doc as unknown as { GState: (o: object) => unknown };
  doc.setGState(withGState.GState({ opacity }));
};

/** Card shapes, the tinted event photo and the perforation seam. */
const drawSurface = (doc: jsPDF, theme: TicketTheme, eventImageDataUrl?: string) => {
  doc.setFillColor(...theme.primary);
  doc.roundedRect(0, 0, MAIN_W, TICKET_H, RADIUS, RADIUS, "F");
  doc.setFillColor(...theme.stub);
  doc.roundedRect(STUB_X, 0, STUB_W, TICKET_H, RADIUS, RADIUS, "F");

  if (eventImageDataUrl) {
    // Inset by a hair so the rounded corners painted above still frame the photo.
    const inset = 0.9;
    const w = MAIN_W - inset * 2;
    doc.addImage(eventImageDataUrl, "JPEG", inset, inset, w, TICKET_H - inset * 2, undefined, "FAST");

    // Tint with the theme colour so photo and card read as one surface.
    doc.setFillColor(...theme.primary);
    setOpacity(doc, 0.45);
    doc.rect(inset, inset, w, TICKET_H - inset * 2, "F");

    // Dark scrim toward the bottom so text stays legible over any photo.
    doc.setFillColor(0, 0, 0);
    setOpacity(doc, 0.28);
    doc.rect(inset, TICKET_H * 0.42, w, TICKET_H * 0.58 - inset, "F");
    setOpacity(doc, 0.18);
    doc.rect(inset, TICKET_H * 0.72, w, TICKET_H * 0.28 - inset, "F");
    setOpacity(doc, 1);
  }

  const notchR = 2.4;
  doc.setFillColor(255, 255, 255);
  doc.circle(SEAM_X, 0, notchR, "F");
  doc.circle(SEAM_X, TICKET_H, notchR, "F");
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.4);
  const dashable = doc as unknown as { setLineDashPattern?: (pattern: number[], phase: number) => void };
  dashable.setLineDashPattern?.([1, 1], 0);
  doc.line(SEAM_X, notchR, SEAM_X, TICKET_H - notchR);
  dashable.setLineDashPattern?.([], 0);
};

/** Seat pill at the top, then title, dates, venue, ids and price anchored to the bottom. */
const drawBodyText = (doc: jsPDF, data: TicketDrawData) => {
  const { ticket, theme } = data;
  const cx = PAD;
  const textW = MAIN_W - PAD * 2;
  const cy = PAD + 2;

  const pillLabel = `${ticket.category.toUpperCase()}  •  SEAT ${ticket.seatLabel}`;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  const pillWidth = doc.getTextWidth(pillLabel) + 8;
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(cx, cy - 3.8, pillWidth, 6.2, 3.1, 3.1, "F");
  doc.setTextColor(...theme.primary);
  doc.text(pillLabel, cx + 4, cy);

  // Bottom-anchored so the block always sits over the darkened part of the photo.
  let by = TICKET_H - PAD;

  doc.setFontSize(12);
  doc.setTextColor(...theme.text);
  doc.text(`Rs. ${ticket.price.toFixed(2)}`, MAIN_W - PAD, by, { align: "right" });

  doc.setFontSize(6.5);
  doc.setFont("helvetica", "normal");
  doc.text(`Ticket ${ticket.uniqueId.slice(0, 13)}  •  Booking ${data.bookingId.slice(0, 8)}`, cx, by);
  by -= 5.4;

  doc.setFontSize(8.2);
  const venueLines = doc.splitTextToSize(data.venueLine, textW).slice(0, 2);
  by -= (venueLines.length - 1) * 4.2;
  doc.text(venueLines, cx, by);
  by -= 4.6;

  if (data.endTimeLine) {
    const endLabel =
      data.endDateLine && data.endDateLine !== data.startDateLine
        ? `Ends: ${data.endDateLine} • ${data.endTimeLine}`
        : `Ends: ${data.endTimeLine}`;
    doc.text(endLabel, cx, by);
    by -= 4.6;
  }

  doc.text(`Starts: ${data.startDateLine} • ${data.startTimeLine}`, cx, by);
  by -= 6;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  const titleLines: string[] = doc.splitTextToSize(data.eventTitle, textW).slice(0, 2).reverse();
  titleLines.forEach((line) => {
    doc.text(line, cx, by);
    by -= 5.2;
  });
};

/** QR code and the rotated title/seat labels on the stub. */
const drawStub = (doc: jsPDF, data: TicketDrawData) => {
  const qrSize = 22;
  const qrX = STUB_X + (STUB_W - qrSize) / 2;
  const qrY = PAD;
  if (data.qrDataUrl) {
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(qrX - 1.5, qrY - 1.5, qrSize + 3, qrSize + 3, 2, 2, "F");
    doc.addImage(data.qrDataUrl, "PNG", qrX, qrY, qrSize, qrSize);
  }

  doc.setTextColor(...data.theme.text);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  const { eventTitle } = data;
  const shortTitle = eventTitle.length > 22 ? `${eventTitle.slice(0, 20)}…` : eventTitle;
  doc.text(shortTitle.toUpperCase(), STUB_X + STUB_W / 2 + 3, TICKET_H - PAD, { angle: 90, align: "left" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.text(`SEAT ${data.ticket.seatLabel}`, STUB_X + STUB_W / 2 - 3, TICKET_H - PAD, { angle: 90, align: "left" });
};

/** Draws one complete ticket on the current PDF page. */
export const drawTicket = (doc: jsPDF, data: TicketDrawData) => {
  drawSurface(doc, data.theme, data.eventImageDataUrl);
  drawBodyText(doc, data);
  drawStub(doc, data);
};
