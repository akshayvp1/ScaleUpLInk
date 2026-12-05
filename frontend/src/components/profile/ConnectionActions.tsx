import { Check, Clock, MessageCircle, UserMinus, UserPlus, X } from "lucide-react";

import type { ConnectionStatusResult } from "../../services/post/postService";

interface ConnectionActionsProps {
  status: ConnectionStatusResult;
  isBusy: boolean;
  onConnect: () => void;
  onCancel: () => void;
  onRespond: (accept: boolean) => void;
  onMessage: () => void;
  /** Shown next to Message once connected, when provided. */
  onRemove?: () => void;
}

const PRIMARY =
  "flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-50";
const OUTLINE =
  "flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm font-medium transition-colors hover:bg-accent disabled:opacity-50";
const ICON = "rounded-lg border border-border p-2 transition-colors disabled:opacity-50";

/** Connect / Pending / Accept + Ignore / Message, depending on the connection status. */
export function ConnectionActions({
  status,
  isBusy,
  onConnect,
  onCancel,
  onRespond,
  onMessage,
  onRemove,
}: ConnectionActionsProps) {
  if (status.status === "accepted") {
    // Messaging is only offered to accepted connections.
    return (
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onMessage}
          className={`${ICON} hover:bg-accent`}
          aria-label="Message"
          title="Send message"
        >
          <MessageCircle className="w-5 h-5 text-foreground" />
        </button>
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            disabled={isBusy}
            className={`${ICON} text-muted-foreground hover:bg-destructive/10 hover:text-destructive`}
            aria-label="Remove connection"
            title="Remove connection"
          >
            <UserMinus className="w-5 h-5" />
          </button>
        )}
      </div>
    );
  }

  if (status.status === "pending" && status.isRequester) {
    return (
      <button type="button" onClick={onCancel} disabled={isBusy} className={`${OUTLINE} text-muted-foreground`}>
        <Clock className="w-4 h-4" /> Pending
      </button>
    );
  }

  if (status.status === "pending") {
    return (
      <div className="flex gap-2">
        <button type="button" onClick={() => onRespond(true)} disabled={isBusy} className={PRIMARY}>
          <Check className="w-4 h-4" /> Accept
        </button>
        <button
          type="button"
          onClick={() => onRespond(false)}
          disabled={isBusy}
          className={`${OUTLINE} text-foreground`}
        >
          <X className="w-4 h-4" /> Ignore
        </button>
      </div>
    );
  }

  // "none" or "rejected": a request can be (re)sent.
  return (
    <button type="button" onClick={onConnect} disabled={isBusy} className={PRIMARY}>
      <UserPlus className="w-4 h-4" /> Connect
    </button>
  );
}

export default ConnectionActions;
