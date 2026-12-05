import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import seatService, { type Seat } from "../../../services/seat/seatServics";
import type { EventModalEvent } from "./eventModalUtils";

const POLL_MS = 15_000;

interface UseEventSeatsOptions {
  event: EventModalEvent | null;
  /** Only fetch while the seats tab is visible and booking is open. */
  active: boolean;
  onClose: () => void;
}

/** Loads and polls an event's seats, and holds seats before going to checkout. */
export function useEventSeats({ event, active, onClose }: UseEventSeatsOptions) {
  const navigate = useNavigate();
  const [seats, setSeats] = useState<Seat[]>([]);
  const [isLoadingSeats, setIsLoadingSeats] = useState(false);
  const [isHolding, setIsHolding] = useState(false);
  const eventId = event?.id;

  useEffect(() => {
    if (event) setSeats([]);
  }, [event]);

  // Re-poll while the tab is open so seats released by other shoppers (or
  // expired holds) become available.
  useEffect(() => {
    if (!eventId || !active) return;
    let cancelled = false;

    const fetchSeats = async (showLoading: boolean) => {
      if (showLoading) setIsLoadingSeats(true);
      try {
        const data = await seatService.getSeatsForEvent(eventId);
        if (!cancelled) setSeats(data);
      } catch {
        if (showLoading && !cancelled) toast.error("Could not load the seat map. Please try again.");
      } finally {
        // Always clear: leaving the tab mid-load must not leave the spinner stuck on return.
        if (showLoading) setIsLoadingSeats(false);
      }
    };

    void fetchSeats(true);
    const timer = window.setInterval(() => void fetchSeats(false), POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [eventId, active]);

  const refreshSeats = useCallback(() => {
    if (!eventId) return;
    seatService
      .getSeatsForEvent(eventId)
      .then(setSeats)
      .catch(() => {
        /* next poll will retry */
      });
  }, [eventId]);

  // Holds the seats server-side FIRST, then navigates, so nobody else can grab
  // them while the user is on the way to checkout.
  const continueToPayment = async (selected: Seat[]) => {
    if (!event?.id || selected.length === 0 || isHolding) return;
    setIsHolding(true);
    try {
      await seatService.holdSeats(event.id, selected.map((s) => s.seatLabel));
      onClose();
      navigate("/checkout/checkout", {
        state: {
          event,
          selectedSeats: selected,
          totalPrice: selected.reduce((sum, s) => sum + s.price, 0),
        },
      });
    } catch {
      toast.error("Some of those seats were just taken. Please reselect.");
      refreshSeats();
    } finally {
      setIsHolding(false);
    }
  };

  return { seats, isLoadingSeats, isHolding, refreshSeats, continueToPayment };
}
