import { useEffect, useMemo, useRef, useState } from "react";
import seatService, { type Seat } from "../../services/seat/seatServics";
import { holdExpiryMs, isHeldBy } from "./seatUtils";

interface UseSeatSelectionOptions {
  seats: Seat[];
  maxSelectable: number;
  currentUserId: string | null;
  onRefreshSeats?: () => void;
}

/**
 * Seat selection state for the seat map: restores seats this user already
 * holds, counts down their hold, drops them when it expires, and releases a
 * hold server-side when the user deselects a seat they were holding.
 */
export function useSeatSelection({ seats, maxSelectable, currentUserId, onRefreshSeats }: UseSeatSelectionOptions) {
  const [selected, setSelected] = useState<Record<string, Seat>>({});
  const [now, setNow] = useState(() => Date.now());
  const initializedEventRef = useRef<string | null>(null);
  const expiredEventRef = useRef<string | null>(null);

  const eventKey = seats[0]?.eventId ?? null;

  const myHeldSeats = useMemo(() => seats.filter((seat) => isHeldBy(seat, currentUserId)), [seats, currentUserId]);

  const nextHoldExpiry = useMemo(() => {
    const timestamps = myHeldSeats.map(holdExpiryMs).filter((value) => Number.isFinite(value));
    return timestamps.length > 0 ? Math.min(...timestamps) : null;
  }, [myHeldSeats]);

  // Pull seats this user already holds back into the selection so returning
  // from checkout doesn't make them look available again.
  useEffect(() => {
    if (myHeldSeats.length === 0) {
      if (seats.length > 0) initializedEventRef.current = eventKey;
      return;
    }
    if (initializedEventRef.current === eventKey) return;

    setSelected((prev) => {
      const next = { ...prev };
      myHeldSeats.forEach((seat) => {
        next[seat.seatLabel] = seat;
      });
      return next;
    });
    initializedEventRef.current = eventKey;
  }, [eventKey, myHeldSeats, seats.length]);

  useEffect(() => {
    if (nextHoldExpiry === null) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [nextHoldExpiry]);

  useEffect(() => {
    if (nextHoldExpiry === null || nextHoldExpiry > now) return;
    if (expiredEventRef.current === eventKey) return;

    expiredEventRef.current = eventKey;
    setSelected((prev) => {
      const next = { ...prev };
      Object.entries(next).forEach(([label, seat]) => {
        const expiry = holdExpiryMs(seat);
        if (Number.isFinite(expiry) && expiry <= now) delete next[label];
      });
      return next;
    });
    onRefreshSeats?.();
  }, [eventKey, nextHoldExpiry, now, onRefreshSeats]);

  const holdSecondsLeft = nextHoldExpiry === null ? null : Math.max(0, Math.ceil((nextHoldExpiry - now) / 1000));

  const toggleSeat = (seat: Seat) => {
    const isDeselecting = !!selected[seat.seatLabel];
    setSelected((prev) => {
      const next = { ...prev };
      if (next[seat.seatLabel]) {
        delete next[seat.seatLabel];
      } else {
        if (Object.keys(next).length >= maxSelectable) return prev;
        next[seat.seatLabel] = seat;
      }
      return next;
    });

    // Giving up a seat we still hold: release it so other shoppers can book it.
    if (isDeselecting && isHeldBy(seat, currentUserId)) {
      seatService
        .releaseSeats(seat.eventId, [seat.seatLabel])
        .then(() => onRefreshSeats?.())
        .catch(() => {
          /* the hold will expire on its own */
        });
    }
  };

  const selectedList = Object.values(selected).sort((a, b) => a.seatLabel.localeCompare(b.seatLabel));
  const total = selectedList.reduce((sum, s) => sum + s.price, 0);

  return { selected, selectedList, total, holdSecondsLeft, toggleSeat };
}
