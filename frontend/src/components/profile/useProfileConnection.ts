import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";

import postService, {
  type ConnectionRecord,
  type ConnectionStatusResult,
} from "../../services/post/postService";
import { getOtherPartyInConnection, type ProfileListUser } from "./profileUtils";

interface Options {
  /** Profile being viewed. */
  userId?: string;
  displayName?: string | null;
  /** Viewer is signed in (required to send a request). */
  isSignedIn: boolean;
  signInMessage: string;
}

/**
 * Connection status between the viewer and a profile, the profile's accepted
 * connections, and the connect / cancel / respond / remove actions.
 */
export function useProfileConnection({ userId, displayName, isSignedIn, signInMessage }: Options) {
  const [status, setStatus] = useState<ConnectionStatusResult>({ status: "none" });
  const [isBusy, setIsBusy] = useState(false);
  const [connections, setConnections] = useState<ConnectionRecord[]>([]);
  const [isListLoading, setIsListLoading] = useState(false);

  const loadConnections = useCallback(async () => {
    if (!userId) return;
    setIsListLoading(true);
    try {
      setConnections(await postService.getConnectionsForUser(userId));
    } catch (err) {
      console.error("Error fetching connections list:", err);
    } finally {
      setIsListLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    // Reset first so a previous profile's status never leaks into this one.
    setStatus({ status: "none" });
    setConnections([]);
    if (!userId) return;

    postService
      .getConnectionStatus(userId)
      .then(setStatus)
      .catch((err) => console.error("Error fetching connection status:", err));
    void loadConnections();
  }, [userId, loadConnections]);

  const run = async (action: () => Promise<void>, context: string, errorMessage: string) => {
    setIsBusy(true);
    try {
      await action();
    } catch (err) {
      console.error(`Error ${context}:`, err);
      toast.error(errorMessage);
    } finally {
      setIsBusy(false);
    }
  };

  const name = displayName || "user";

  const connect = async () => {
    if (!userId) return;
    if (!isSignedIn) {
      toast.error(signInMessage);
      return;
    }
    await run(async () => {
      const created = await postService.sendConnectionRequest(userId);
      setStatus({ status: "pending", connectionId: created._id, isRequester: true });
      toast.success(`Connection request sent to ${name}`);
    }, "sending connection request", "Could not send request. Please try again.");
  };

  const cancel = async () => {
    const { connectionId } = status;
    if (!connectionId) return;
    await run(async () => {
      await postService.cancelConnectionRequest(connectionId);
      setStatus({ status: "none" });
    }, "cancelling connection request", "Could not cancel the request.");
  };

  const respond = async (accept: boolean) => {
    const { connectionId } = status;
    if (!connectionId) return;
    await run(async () => {
      await postService.respondToConnectionRequest(connectionId, accept);
      setStatus((prev) => ({ ...prev, status: accept ? "accepted" : "rejected" }));
      toast.success(accept ? `You're now connected with ${displayName || "this user"}` : "Request ignored");
      // The connection count changed: refresh it instead of showing a stale number.
      if (accept) void loadConnections();
    }, "responding to connection request", "Something went wrong. Please try again.");
  };

  const remove = async () => {
    if (!userId) return;
    if (!window.confirm("Remove this connection? You will need to send a new request to reconnect.")) {
      return;
    }
    await run(async () => {
      await postService.removeConnection(userId);
      setStatus({ status: "none" });
      toast.success("Connection removed");
      void loadConnections();
    }, "removing connection", "Could not remove the connection. Please try again.");
  };

  const users: ProfileListUser[] = useMemo(
    () => (userId ? connections.map((c) => getOtherPartyInConnection(c, userId)) : []),
    [connections, userId]
  );

  return { status, isBusy, connections, users, isListLoading, connect, cancel, respond, remove };
}
