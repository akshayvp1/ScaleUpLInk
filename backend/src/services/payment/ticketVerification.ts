import mongoose from "mongoose";
import { paymentStatus } from "../../constants/paymentStatus";
import { IBooking, ITicket } from "../../interfaces/IBooking";
import { TicketVerificationResponse } from "./interface/IPaymentService";
import { PaymentDeps } from "./stripeIntents";

interface TicketEventSummary {
  _id: mongoose.Types.ObjectId;
  eventTitle: string;
  startDate: Date;
  startTime: string;
  venueName: string;
  city: string;
}

interface TicketContext {
  booking: IBooking;
  ticket: ITicket;
  event: TicketEventSummary;
}

type TicketDeps = Pick<PaymentDeps, "paymentRepository" | "eventModel">;

/** Accepts a raw ticket code, or the JSON payload ({ code }) older ticket PDFs encoded. */
export const extractTicketCode = (qrCode: string): string => {
  const raw = (qrCode ?? "").trim();
  if (!raw) return "";

  if (raw.startsWith("{")) {
    try {
      const parsed = JSON.parse(raw) as { code?: unknown };
      if (typeof parsed.code === "string") return parsed.code.trim();
    } catch {
      // Not valid JSON; fall through and treat it as a raw code.
    }
  }

  return raw;
};

async function loadTicketContext(
  { paymentRepository, eventModel }: TicketDeps,
  qrCode: string,
  requesterId: string,
  requesterRole?: string
): Promise<TicketContext> {
  const code = extractTicketCode(qrCode);
  if (!code) throw new Error("Ticket code is required");
  if (!requesterId) throw new Error("Unauthorized");

  const booking = await paymentRepository.findTicketByQrCode(code);
  if (!booking) throw new Error("Ticket not found");

  const ticket = (booking.tickets ?? []).find((item) => item.uniqueQrCode === code);
  if (!ticket) throw new Error("Ticket not found");

  const event = await eventModel
    .findById(booking.eventId)
    .select("user_id eventTitle startDate startTime venueName city")
    .lean();

  if (!event) throw new Error("Event not found for this ticket");

  if (requesterRole !== "admin" && event.user_id.toString() !== requesterId) {
    throw new Error("You can only verify tickets for your own events");
  }

  return { booking, ticket, event: event as unknown as TicketEventSummary };
}

const ticketMessage = (booking: IBooking, ticket: ITicket, checkedIn: boolean): string => {
  if (booking.paymentStatus !== paymentStatus.PAID) return "This booking has not been paid.";
  if (ticket.status === "used") return "This ticket has already been checked in.";
  if (ticket.status === "cancelled") return "This ticket has been cancelled.";
  return checkedIn ? "Ticket checked in successfully." : "Ticket is valid.";
};

function buildTicketResponse(context: TicketContext, checkedIn: boolean): TicketVerificationResponse {
  const { booking, ticket, event } = context;

  return {
    valid: booking.paymentStatus === paymentStatus.PAID && ticket.status === "active",
    message: ticketMessage(booking, ticket, checkedIn),
    checkedIn,
    ticket,
    bookingId: booking.bookingId,
    eventId: booking.eventId.toString(),
    eventTitle: event.eventTitle,
    eventStartDate: event.startDate,
    eventStartTime: event.startTime,
    venueName: event.venueName,
    city: event.city,
  };
}

export async function verifyTicket(
  deps: TicketDeps,
  qrCode: string,
  requesterId: string,
  requesterRole?: string
): Promise<TicketVerificationResponse> {
  const context = await loadTicketContext(deps, qrCode, requesterId, requesterRole);
  return buildTicketResponse(context, false);
}

export async function checkInTicket(
  deps: TicketDeps,
  qrCode: string,
  requesterId: string,
  requesterRole?: string
): Promise<TicketVerificationResponse> {
  const { paymentRepository } = deps;
  const context = await loadTicketContext(deps, qrCode, requesterId, requesterRole);
  const qr = context.ticket.uniqueQrCode;

  if (context.booking.paymentStatus !== paymentStatus.PAID) {
    return buildTicketResponse(context, false);
  }

  if (context.ticket.status !== "active") {
    return buildTicketResponse(context, context.ticket.status === "used");
  }

  const updated = await paymentRepository.markTicketUsed(context.booking.bookingId, qr);

  if (!updated) {
    // Another scanner won the race. Re-read so the response reflects the
    // actual final ticket state.
    const latest = await paymentRepository.findTicketByQrCode(qr);
    const latestTicket = latest?.tickets.find((item) => item.uniqueQrCode === qr);

    if (latest && latestTicket) {
      return buildTicketResponse(
        { ...context, booking: latest, ticket: latestTicket },
        latestTicket.status === "used"
      );
    }

    return buildTicketResponse(context, false);
  }

  const updatedTicket = updated.tickets.find((item) => item.uniqueQrCode === qr);

  return buildTicketResponse(
    { ...context, booking: updated, ticket: updatedTicket ?? { ...context.ticket, status: "used" } },
    true
  );
}
