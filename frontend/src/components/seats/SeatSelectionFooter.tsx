import type { Seat } from "../../services/seat/seatServics";
import { formatCountdown } from "./seatUtils";

interface SeatSelectionFooterProps {
  selectedList: Seat[];
  total: number;
  maxSelectable: number;
  holdMinutes: number;
  holdSecondsLeft: number | null;
  isSubmitting: boolean;
  onRemove: (seat: Seat) => void;
  onContinue: () => void;
}

/** Selected-seat chips, hold timer, running total and the continue button. */
export function SeatSelectionFooter({
  selectedList,
  total,
  maxSelectable,
  holdMinutes,
  holdSecondsLeft,
  isSubmitting,
  onRemove,
  onContinue,
}: SeatSelectionFooterProps) {
  const canContinue = selectedList.length > 0 && !isSubmitting;

  return (
    <div className="flex flex-col gap-4 border-t border-border bg-muted/50 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        {selectedList.length === 0 ? (
          <p className="text-sm text-muted-foreground">Tap seats above to select — up to {maxSelectable} at a time.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {selectedList.map((s) => (
              <span
                key={s.seatLabel}
                className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
              >
                {s.seatLabel}
                <button
                  type="button"
                  onClick={() => onRemove(s)}
                  className="text-primary hover:text-primary"
                  aria-label={`Remove seat ${s.seatLabel}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
        {selectedList.length > 0 && holdSecondsLeft === null && (
          <p className="mt-2 text-[11px] text-muted-foreground">
            Seats are held for {holdMinutes} minutes once you continue to payment.
          </p>
        )}
        {holdSecondsLeft !== null && (
          <p
            className={`mt-2 text-[11px] font-medium ${holdSecondsLeft <= 60 ? "text-destructive" : "text-muted-foreground"}`}
            role="status"
            aria-live="polite"
          >
            {holdSecondsLeft > 0
              ? `Your seats are held for ${formatCountdown(holdSecondsLeft)}. Complete payment before the timer ends.`
              : "Your seat hold has expired. Please select seats again."}
          </p>
        )}
      </div>

      <div className="flex items-center gap-4">
        <div className="text-right">
          <div className="text-xs text-muted-foreground">Total</div>
          <div className="text-xl font-bold text-primary">₹{total.toFixed(2)}</div>
        </div>
        <button
          type="button"
          disabled={!canContinue}
          onClick={onContinue}
          className={`rounded-xl px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors ${
            canContinue ? "bg-primary hover:bg-primary/90" : "cursor-not-allowed bg-muted"
          }`}
        >
          {isSubmitting ? "Holding seats…" : "Continue to payment"}
        </button>
      </div>
    </div>
  );
}

export default SeatSelectionFooter;
