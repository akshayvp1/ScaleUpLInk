import type { BookingTicket } from "../../../../services/stripe/stripeService";

// Each ticket is rendered on its OWN page, sized exactly to the ticket (no A4
// page, no leftover blank space): coloured body + photo + darker side stub
// with a QR code, separated by a dashed "perforation" line with notches.

export type Rgb = [number, number, number];

export interface TicketTheme {
  primary: Rgb;
  stub: Rgb;
  text: Rgb;
}

export const TICKET_THEMES: TicketTheme[] = [
  { primary: [217, 143, 33], stub: [173, 111, 20], text: [255, 255, 255] }, // gold
  { primary: [30, 41, 59], stub: [15, 23, 42], text: [255, 255, 255] }, // navy
  { primary: [249, 115, 22], stub: [194, 84, 13], text: [255, 255, 255] }, // orange
  { primary: [15, 118, 110], stub: [10, 90, 84], text: [255, 255, 255] }, // teal
];

// Page size in mm: a landscape ticket strip.
export const TICKET_W = 190;
export const TICKET_H = 62;

export const RADIUS = 3;
export const PAD = 5;
export const STUB_W = 34;
export const GAP = 1.6;
/** Width of the main (photo) body, left of the perforation. */
export const MAIN_W = TICKET_W - STUB_W - GAP;
export const STUB_X = TICKET_W - STUB_W;
export const SEAM_X = MAIN_W + GAP / 2;

/** Everything needed to draw one ticket page. */
export interface TicketDrawData {
  eventTitle: string;
  venueLine: string;
  startDateLine: string;
  startTimeLine: string;
  endDateLine: string | null;
  endTimeLine?: string;
  ticket: BookingTicket;
  qrDataUrl?: string;
  eventImageDataUrl?: string;
  bookingId: string;
  theme: TicketTheme;
}
