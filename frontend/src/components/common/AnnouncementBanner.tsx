import { useState } from "react";
import { Megaphone, X } from "lucide-react";

const DISMISS_KEY = "announcement:dismissed";

/** Admin announcement shown above every page until the member dismisses this exact text. */
export function AnnouncementBanner({ text }: { text: string }) {
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(DISMISS_KEY));
  if (!text || dismissed === text) return null;

  return (
    <div role="status" className="mb-4 flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm">
      <Megaphone className="mt-0.5 size-4 shrink-0 text-primary" />
      <p className="min-w-0 flex-1 break-words">{text}</p>
      <button
        type="button"
        aria-label="Dismiss announcement"
        className="rounded-md p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
        onClick={() => {
          localStorage.setItem(DISMISS_KEY, text);
          setDismissed(text);
        }}
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

export default AnnouncementBanner;
