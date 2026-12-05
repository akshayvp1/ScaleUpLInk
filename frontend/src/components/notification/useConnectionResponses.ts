import { useCallback, useState } from "react";
import { toast } from "react-hot-toast";

import notificationService, {
  type AppNotification,
  type ConnectionStatus,
} from "../../services/notification/notificationService";
import postService from "../../services/post/postService";
import { getConnectionId, getSenderId, getSenderName } from "./notificationUtils";

const RESOLVED_TOAST: Partial<Record<ConnectionStatus, () => void>> = {
  accepted: () => toast.success("Connection request was accepted."),
  rejected: () => toast.success("Connection request was ignored."),
  pending: () => toast.error("Unable to respond to the connection request."),
};

/**
 * Real backend status of each connection request shown in the list, keyed by
 * connection id, plus the accept / ignore action.
 */
export function useConnectionResponses(markRead: (notification: AppNotification) => Promise<void>) {
  const [statuses, setStatuses] = useState<Record<string, ConnectionStatus>>({});
  const [respondingId, setRespondingId] = useState<string | null>(null);

  const setStatus = (connectionId: string, status: ConnectionStatus) =>
    setStatuses((previous) => ({ ...previous, [connectionId]: status }));

  const loadStatuses = useCallback(async (list: AppNotification[]) => {
    const requests = list.filter((notification) => notification.type === "connection_request");
    if (requests.length === 0) return;

    const entries = await Promise.all(
      requests.map(async (notification) => {
        const senderId = getSenderId(notification);
        if (!senderId) return null;
        try {
          const result = await notificationService.getConnectionStatus(senderId);
          const connectionId = getConnectionId(notification) || result.connectionId;
          return connectionId ? ([connectionId, result.status] as const) : null;
        } catch (error) {
          console.error("Failed to load connection status:", error);
          return null;
        }
      })
    );

    const loaded = Object.fromEntries(entries.filter((entry) => entry !== null));
    setStatuses((previous) => ({ ...previous, ...loaded }));
  }, []);

  /** After a failed respond, ask the backend what actually happened. */
  const reconcile = async (notification: AppNotification, connectionId: string) => {
    try {
      const senderId = getSenderId(notification);
      if (senderId) {
        const { status } = await notificationService.getConnectionStatus(senderId);
        setStatus(connectionId, status);
        const showToast = RESOLVED_TOAST[status];
        if (showToast) {
          showToast();
          return;
        }
      }
    } catch (statusError) {
      console.error("Failed to verify connection status:", statusError);
    }
    toast.error("Unable to update the connection request.");
  };

  const respond = async (notification: AppNotification, accept: boolean) => {
    const connectionId = getConnectionId(notification);
    if (!connectionId) {
      toast.error("Connection information is missing.");
      return;
    }

    // Already resolved on the backend: never call respond twice.
    const current = statuses[connectionId];
    if (current === "accepted" || current === "rejected") return;

    setRespondingId(connectionId);
    try {
      const result = await postService.respondToConnectionRequest(connectionId, accept);
      setStatus(connectionId, result?.status || (accept ? "accepted" : "rejected"));
      await markRead(notification);
      toast.success(
        accept ? `You're now connected with ${getSenderName(notification)}` : "Request ignored"
      );
    } catch (error) {
      console.error("Error responding to connection request:", error);
      await reconcile(notification, connectionId);
    } finally {
      setRespondingId(null);
    }
  };

  return { statuses, respondingId, loadStatuses, respond };
}
