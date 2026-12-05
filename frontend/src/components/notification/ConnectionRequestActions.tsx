import { Check, X } from "lucide-react";

import type { ConnectionStatus } from "../../services/notification/notificationService";

interface ConnectionRequestActionsProps {
  status?: ConnectionStatus;
  isBusy: boolean;
  onRespond: (accept: boolean) => void;
}

const BUTTON_BASE =
  "flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg disabled:opacity-50 transition-opacity";

/** Accept / Ignore buttons for a pending request, or its resolved state. */
export function ConnectionRequestActions({ status, isBusy, onRespond }: ConnectionRequestActionsProps) {
  if (status === "accepted") {
    return (
      <span className="flex flex-shrink-0 items-center gap-1.5 text-xs font-semibold text-success">
        <Check className="w-4 h-4" />
        Accepted
      </span>
    );
  }

  if (status === "rejected") {
    return (
      <span className="flex items-center gap-1.5 flex-shrink-0 text-xs font-semibold text-muted-foreground">
        <X className="w-4 h-4" />
        Ignored
      </span>
    );
  }

  return (
    <div className="flex gap-2 flex-shrink-0" onClick={(event) => event.stopPropagation()}>
      <button
        type="button"
        disabled={isBusy}
        onClick={() => onRespond(true)}
        aria-label="Accept connection request"
        className={`${BUTTON_BASE} bg-primary text-primary-foreground hover:opacity-90`}
      >
        <Check className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{isBusy ? "..." : "Accept"}</span>
      </button>

      <button
        type="button"
        disabled={isBusy}
        onClick={() => onRespond(false)}
        aria-label="Ignore connection request"
        className={`${BUTTON_BASE} border border-border text-foreground hover:bg-accent`}
      >
        <X className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{isBusy ? "..." : "Ignore"}</span>
      </button>
    </div>
  );
}

export default ConnectionRequestActions;
