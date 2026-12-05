import { Trash2 } from "lucide-react";
import { formatClock } from "../message/messageFormat";

/** Shown in place of the input while a voice note is recording. */
export function RecordingBar({ elapsed, onDiscard }: { elapsed: number; onDiscard: () => void }) {
  return (
    <div className="flex h-11 flex-1 items-center gap-3 rounded-3xl bg-muted px-3">
      <button
        type="button"
        onClick={onDiscard}
        className="rounded-full p-1.5 text-destructive hover:bg-destructive/10"
        aria-label="Delete voice message"
      >
        <Trash2 className="size-5" />
      </button>
      <span className="size-2.5 animate-pulse rounded-full bg-destructive" aria-hidden />
      <span className="font-mono text-sm tabular-nums">{formatClock(elapsed)}</span>
      <span className="truncate text-sm text-muted-foreground">Recording…</span>
    </div>
  );
}
