import { useCallback, useEffect, useMemo, useState } from "react";

import notificationService, {
  type AppNotification,
} from "../../services/notification/notificationService";
import { onNotificationReceived } from "../../services/notification/notificationEvents";
import { groupByBucket } from "./notificationBuckets";
import { useConnectionResponses } from "./useConnectionResponses";

const PAGE_SIZE = 20;
const LOAD_ERROR = "Could not load notifications. Pull to refresh or try again.";

/** "initial" shows the spinner, "more" appends a page, "refresh" reloads page 1 silently. */
type LoadMode = "initial" | "more" | "refresh";

const setRead = (list: AppNotification[], id: string, isRead: boolean) =>
  list.map((notification) => (notification._id === id ? { ...notification, isRead } : notification));

/** State and actions for the full notifications page. */
export function useNotifications() {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const markRead = useCallback(async (notification: AppNotification) => {
    if (notification.isRead) return;
    const id = notification._id;

    setNotifications((previous) => setRead(previous, id, true));
    setUnreadCount((previous) => Math.max(0, previous - 1));

    try {
      await notificationService.markAsRead(id);
    } catch (markError) {
      console.error("Failed to mark notification as read:", markError);
      setNotifications((previous) => setRead(previous, id, false));
      setUnreadCount((previous) => previous + 1);
    }
  }, []);

  const connections = useConnectionResponses(markRead);
  const { loadStatuses } = connections;

  const loadPage = useCallback(
    async (pageNumber: number, mode: LoadMode) => {
      if (mode === "initial") setIsLoading(true);
      if (mode === "more") setIsLoadingMore(true);
      if (mode !== "refresh") setError(null);

      try {
        const result = await notificationService.getNotifications(pageNumber, PAGE_SIZE);
        const fetched = result.notifications;

        setUnreadCount(result.unreadCount);
        setHasMore(fetched.length === PAGE_SIZE);
        setPage(pageNumber);
        setNotifications((previous) => (mode === "more" ? [...previous, ...fetched] : fetched));
        // Every page, not just the first, needs real request statuses.
        await loadStatuses(fetched);
      } catch (loadError) {
        console.error("Failed to load notifications:", loadError);
        if (mode !== "refresh") setError(LOAD_ERROR);
      } finally {
        if (mode === "initial") setIsLoading(false);
        if (mode === "more") setIsLoadingMore(false);
      }
    },
    [loadStatuses]
  );

  useEffect(() => {
    void loadPage(1, "initial");
  }, [loadPage]);

  useEffect(() => onNotificationReceived(() => void loadPage(1, "refresh")), [loadPage]);

  const loadMore = () => {
    if (isLoadingMore || !hasMore) return;
    void loadPage(page + 1, "more");
  };

  const markAllRead = async () => {
    const previousNotifications = notifications;
    const previousUnread = unreadCount;

    setNotifications((previous) => previous.map((notification) => ({ ...notification, isRead: true })));
    setUnreadCount(0);

    try {
      await notificationService.markAllAsRead();
    } catch {
      setNotifications(previousNotifications);
      setUnreadCount(previousUnread);
      setError("Failed to mark all as read.");
    }
  };

  const grouped = useMemo(() => groupByBucket(notifications), [notifications]);

  return {
    notifications,
    grouped,
    hasMore,
    isLoading,
    isLoadingMore,
    unreadCount,
    error,
    loadMore,
    markRead,
    markAllRead,
    connectionStatuses: connections.statuses,
    respondingConnectionId: connections.respondingId,
    respondToConnection: connections.respond,
  };
}
