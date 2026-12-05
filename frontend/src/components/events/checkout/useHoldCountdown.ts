import { useEffect, useState } from "react";
import { formatCountdown } from "../../seats/seatUtils";

export const HOLD_MINUTES = 5;

/**
 * Countdown showing how long the seat hold is valid. If it hits zero before
 * payment completes, the backend will already have released the seats; this
 * just makes that visible so the user isn't surprised by a failure.
 */
export function useHoldCountdown(active: boolean) {
  const [secondsLeft, setSecondsLeft] = useState<number>(HOLD_MINUTES * 60);
  useEffect(() => {
    if (!active) return;
    const interval = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(interval);
  }, [active]);
  return { secondsLeft, display: formatCountdown(secondsLeft) };
}
