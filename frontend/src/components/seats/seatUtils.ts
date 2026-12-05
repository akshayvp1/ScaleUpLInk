import type { Seat } from "../../services/seat/seatServics";

/** "m:ss" for a number of seconds, e.g. 125 -> "2:05". */
export const formatCountdown = (totalSeconds: number) => {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
};

/** True when the seat is currently held by the given user. */
export const isHeldBy = (seat: Seat, userId: string | null | undefined) =>
  seat.status === "held" && !!userId && seat.heldBy === userId;

/** Hold expiry as epoch ms, or NaN when unknown. */
export const holdExpiryMs = (seat: Seat) => (seat.holdExpiresAt ? new Date(seat.holdExpiresAt).getTime() : NaN);

export const CATEGORY_LABEL_CLASS: Record<string, string> = {
  VIP: "text-warning",
  Premium: "text-primary",
  General: "text-muted-foreground",
};
