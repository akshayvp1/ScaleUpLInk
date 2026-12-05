import { useState } from "react";
import { Check, Clock, Loader2, UserPlus } from "lucide-react";
import { toast } from "react-hot-toast";

import { Button } from "../ui/button";
import postService from "../../services/post/postService";
import type { FeedConnectionStatus } from "../../types/feed.types";
import { getErrorMessage, isSubscriptionRequired } from "../../lib/apiError";
import { emitAppEvent } from "../../lib/appEvents";
import { cn } from "../../lib/utils";

interface ConnectButtonProps {
  userId: string;
  status: FeedConnectionStatus;
  onChange: (status: FeedConnectionStatus) => void;
  size?: "sm" | "xs";
  className?: string;
}

/**
 * Connect / Pending / Accept / Connected button. Free users who hit the
 * investor-connection limit get the upgrade dialog instead of an error toast.
 */
export function ConnectButton({ userId, status, onChange, size = "sm", className }: ConnectButtonProps) {
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<FeedConnectionStatus>) => {
    setBusy(true);
    try {
      onChange(await action());
    } catch (error) {
      if (isSubscriptionRequired(error)) {
        emitAppEvent("subscription:required", { message: getErrorMessage(error) });
      } else {
        toast.error(getErrorMessage(error));
      }
    } finally {
      setBusy(false);
    }
  };

  if (status.status === "self") return null;

  if (status.status === "accepted") {
    return (
      <span className={cn("inline-flex items-center gap-1 text-xs font-medium text-muted-foreground", className)}>
        <Check className="size-3.5" /> Connected
      </span>
    );
  }

  if (status.status === "pending" && !status.isRequester && status.connectionId) {
    const connectionId = status.connectionId;
    return (
      <Button
        size={size}
        className={cn("rounded-full", className)}
        disabled={busy}
        onClick={() =>
          run(async () => {
            await postService.respondToConnectionRequest(connectionId, true);
            toast.success("Connection accepted");
            return { status: "accepted", connectionId };
          })
        }
      >
        {busy ? <Loader2 className="animate-spin" /> : <Check />} Accept
      </Button>
    );
  }

  if (status.status === "pending") {
    const connectionId = status.connectionId;
    return (
      <Button
        size={size}
        variant="outline"
        className={cn("rounded-full", className)}
        disabled={busy || !connectionId}
        title="Withdraw request"
        onClick={() =>
          connectionId &&
          run(async () => {
            await postService.cancelConnectionRequest(connectionId);
            return { status: "none" };
          })
        }
      >
        {busy ? <Loader2 className="animate-spin" /> : <Clock />} Pending
      </Button>
    );
  }

  return (
    <Button
      size={size}
      variant="outline"
      className={cn("rounded-full border-primary/40 text-primary hover:bg-primary/10 hover:text-primary", className)}
      disabled={busy}
      onClick={() =>
        run(async () => {
          const created = await postService.sendConnectionRequest(userId);
          toast.success("Connection request sent");
          return { status: "pending", connectionId: created._id, isRequester: true };
        })
      }
    >
      {busy ? <Loader2 className="animate-spin" /> : <UserPlus />} Connect
    </Button>
  );
}

export default ConnectButton;
