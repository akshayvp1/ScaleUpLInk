// src/components/seats/SeatMap.tsx
import React, { useMemo } from "react";
import { Seat } from "../../services/seat/seatServics";
import { SeatButton } from "./SeatButton";
import { SeatLegend } from "./SeatLegend";
import { SeatSelectionFooter } from "./SeatSelectionFooter";
import { useSeatSelection } from "./useSeatSelection";
import { CATEGORY_LABEL_CLASS, isHeldBy } from "./seatUtils";

interface SeatMapProps {
  seats: Seat[];
  rows: string[]; // display order, e.g. ["A","B","C","D","E","F"]
  aisleAfter?: number; // seat number after which to render a visual gap
  maxSelectable?: number;
  holdMinutes?: number;
  currentUserId?: string | null;
  onContinue: (selected: Seat[]) => void;
  onRefreshSeats?: () => void;
  isSubmitting?: boolean;
}

const SeatMap: React.FC<SeatMapProps> = ({
  seats,
  rows,
  aisleAfter = 6,
  maxSelectable = 8,
  holdMinutes = 5,
  currentUserId = null,
  onContinue,
  onRefreshSeats,
  isSubmitting = false,
}) => {
  const { selected, selectedList, total, holdSecondsLeft, toggleSeat } = useSeatSelection({
    seats,
    maxSelectable,
    currentUserId,
    onRefreshSeats,
  });

  const seatsByRow = useMemo(() => {
    const map: Record<string, Seat[]> = {};
    rows.forEach((row) => {
      map[row] = seats.filter((s) => s.row === row).sort((a, b) => a.number - b.number);
    });
    return map;
  }, [seats, rows]);

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
      <div className="h-1 w-full bg-primary" />

      <div className="p-5 md:p-8">
        {/* Stage */}
        <div className="mb-8 flex flex-col items-center">
          <div
            className="h-2.5 w-2/3 rounded-t-full bg-gradient-to-b from-muted-foreground/30 to-muted-foreground/10"
            style={{ clipPath: "ellipse(50% 100% at 50% 100%)" }}
          />
          <span className="mt-2 text-[11px] font-medium uppercase tracking-[0.3em] text-muted-foreground">
            Stage this way
          </span>
        </div>

        {/* Seat grid */}
        <div className="flex flex-col items-center gap-2 overflow-x-auto pb-2">
          {rows.map((row) => {
            const rowSeats = seatsByRow[row] || [];
            const category = rowSeats[0]?.category;
            return (
              <div key={row} className="flex items-center gap-3">
                <span className="w-4 text-xs font-semibold text-muted-foreground">{row}</span>
                <div className="flex items-center gap-1.5">
                  {rowSeats.map((seat) => {
                    const isMine = isHeldBy(seat, currentUserId);
                    return (
                      <React.Fragment key={seat.seatLabel}>
                        <SeatButton
                          seat={seat}
                          isSelected={!!selected[seat.seatLabel]}
                          isMine={isMine}
                          onToggle={toggleSeat}
                        />
                        {seat.number === aisleAfter && <div className="w-4" />}
                      </React.Fragment>
                    );
                  })}
                </div>
                {category && (
                  <span className={`w-16 text-[10px] font-medium ${CATEGORY_LABEL_CLASS[category] || "text-muted-foreground"}`}>
                    {category}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <SeatLegend />
      </div>

      <SeatSelectionFooter
        selectedList={selectedList}
        total={total}
        maxSelectable={maxSelectable}
        holdMinutes={holdMinutes}
        holdSecondsLeft={holdSecondsLeft}
        isSubmitting={isSubmitting}
        onRemove={toggleSeat}
        onContinue={() => onContinue(selectedList)}
      />
    </div>
  );
};

export default SeatMap;
