import { useEffect, useState } from "react";
import QRCode from "qrcode";
import toast from "react-hot-toast";
import StripeService, { type FullBookingDetails } from "../../../services/stripe/stripeService";
import { generateTicketPDF } from "./pdf/generateTicketPdf";

/** Loads a booking, renders a QR code per ticket, and builds the ticket PDF. */
export function useBookingDetails(bookingId: string | undefined) {
  const [booking, setBooking] = useState<FullBookingDetails | null>(null);
  const [qrDataUrls, setQrDataUrls] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    if (!bookingId) {
      setError("No booking reference provided.");
      setIsLoading(false);
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    StripeService.getBookingDetails(bookingId)
      .then((details) => {
        if (!cancelled) setBooking(details);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load booking details.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [bookingId]);

  useEffect(() => {
    if (!booking) return;
    let cancelled = false;
    Promise.all(
      booking.tickets.map(async (ticket) => {
        const dataUrl = await QRCode.toDataURL(ticket.uniqueQrCode.trim(), { width: 200, margin: 1 });
        return [ticket.uniqueId, dataUrl] as const;
      }),
    )
      .then((entries) => {
        if (!cancelled) setQrDataUrls(Object.fromEntries(entries));
      })
      .catch(() => {
        if (!cancelled) toast.error("Couldn't generate the ticket QR codes. Please refresh the page.");
      });
    return () => {
      cancelled = true;
    };
  }, [booking]);

  // Downloading before the QR codes exist would produce tickets that can't be scanned.
  const qrReady = !!booking && booking.tickets.every((ticket) => !!qrDataUrls[ticket.uniqueId]);

  const download = async () => {
    if (!booking || !qrReady || isDownloading) return;
    setIsDownloading(true);
    try {
      await generateTicketPDF(booking, qrDataUrls);
    } catch {
      toast.error("Couldn't create the ticket PDF. Please try again.");
    } finally {
      setIsDownloading(false);
    }
  };

  return { booking, qrDataUrls, isLoading, error, isDownloading, qrReady, download };
}
