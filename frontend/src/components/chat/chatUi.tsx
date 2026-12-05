import { Loader2 } from "lucide-react";
import { format, isThisWeek, isThisYear, isToday, isYesterday } from "date-fns";

/** Messages still "sending" after this are shown as failed with a retry. */
export const SEND_TIMEOUT_MS = 15000;

/** Unique id for an optimistic message (two sends in the same millisecond can't collide). */
export const createTempId = () => `temp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

/** WhatsApp-style day label: Today, Yesterday, Monday, 12 March, 12 March 2024. */
export function dayLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  if (isToday(date)) return "Today";
  if (isYesterday(date)) return "Yesterday";
  if (isThisWeek(date)) return format(date, "EEEE");
  return format(date, isThisYear(date) ? "d MMMM" : "d MMMM yyyy");
}

/** True when `current` starts a new day compared with `previous`. */
export function startsNewDay(previous: string | undefined, current: string): boolean {
  if (!previous) return true;
  return new Date(previous).toDateString() !== new Date(current).toDateString();
}

export function DateDivider({ iso }: { iso: string }) {
  const label = dayLabel(iso);
  if (!label) return null;
  return (
    <div className="sticky top-1 z-[1] flex justify-center py-1" role="separator" aria-label={label}>
      <span className="rounded-full bg-muted/95 px-3 py-1 text-[11px] font-medium text-muted-foreground shadow-sm backdrop-blur">
        {label}
      </span>
    </div>
  );
}

export function LoadEarlierButton({ loading, onClick }: { loading: boolean; onClick: () => void }) {
  return (
    <div className="flex justify-center py-1">
      <button
        type="button"
        onClick={onClick}
        disabled={loading}
        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground hover:text-foreground disabled:opacity-60"
      >
        {loading && <Loader2 className="size-3 animate-spin" />}
        {loading ? "Loading…" : "Load earlier messages"}
      </button>
    </div>
  );
}

export function MessageListSkeleton() {
  return (
    <div className="flex flex-1 flex-col justify-end gap-3" aria-busy="true" aria-label="Loading messages">
      {[60, 40, 70, 35, 55].map((width, index) => (
        <div key={index} className={`flex ${index % 2 ? "justify-end" : "justify-start"}`}>
          <div className="h-10 animate-pulse rounded-2xl bg-muted" style={{ width: `${width}%` }} />
        </div>
      ))}
    </div>
  );
}
