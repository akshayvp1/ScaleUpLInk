import type { Seat } from "../../services/seat/seatServics";

interface SeatButtonProps {
  seat: Seat;
  isSelected: boolean;
  isMine: boolean;
  onToggle: (seat: Seat) => void;
}

const BASE =
  "relative flex items-center justify-center w-7 h-7 md:w-8 md:h-8 rounded-t-md text-[10px] font-semibold transition-all duration-150 select-none";

const Check = ({ className, strokeWidth }: { className: string; strokeWidth: string }) => (
  <svg viewBox="0 0 12 12" className={className}>
    <path d="M2 6l3 3 5-6" stroke="currentColor" strokeWidth={strokeWidth} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** A single seat: sold, held by someone else, or selectable. */
export function SeatButton({ seat, isSelected, isMine, onToggle }: SeatButtonProps) {
  if (seat.status === "booked") {
    return (
      <div
        title={`${seat.seatLabel} · Sold`}
        className={`${BASE} cursor-not-allowed bg-muted text-muted-foreground`}
        aria-disabled="true"
      >
        <Check className="h-3 w-3" strokeWidth="1.5" />
      </div>
    );
  }

  // Held by someone else -> disabled. Held by me (isMine) -> clickable like any other seat.
  if (seat.status === "held" && !isMine) {
    return (
      <div
        title={`${seat.seatLabel} · Being selected by another user`}
        className={`${BASE} cursor-not-allowed border border-dashed border-input bg-muted text-muted-foreground/60`}
        aria-disabled="true"
      >
        {seat.number}
      </div>
    );
  }

  return (
    <button
      type="button"
      title={`${seat.seatLabel} · ${seat.category} · ₹${seat.price}`}
      onClick={() => onToggle(seat)}
      aria-pressed={isSelected}
      className={`${BASE} border ${
        isSelected
          ? "scale-105 border-primary bg-primary text-white shadow-sm"
          : "border-input bg-card text-muted-foreground hover:border-primary/40 hover:text-primary"
      }`}
    >
      {isSelected ? <Check className="h-3.5 w-3.5" strokeWidth="1.6" /> : seat.number}
    </button>
  );
}

export default SeatButton;
