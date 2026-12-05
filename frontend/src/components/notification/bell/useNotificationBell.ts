import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-hot-toast";

import notificationService, {
  type AppNotification,
} from "../../../services/notification/notificationService";
import { onNotificationReceived } from "../../../services/notification/notificationEvents";

const POLL_INTERVAL_MS = 30000;

/** Latest notifications for the header bell: polled, pushed, and closable on outside click. */
export function useNotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await notificationService.getNotifications();
      setNotifications(result.notifications);
      setUnreadCount(result.unreadCount);
    } catch (error) {
      console.error("Failed to load notifications:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => onNotificationReceived(() => void load()), [load]);

  useEffect(() => {
    void load();
    const interval = setInterval(() => void load(), POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [load]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggle = () => {
    setIsOpen((previous) => !previous);
    if (!isOpen) void load();
  };

  const markRead = async (notification: AppNotification) => {
    if (notification.isRead) return;
    try {
      await notificationService.markAsRead(notification._id);
      setNotifications((previous) =>
        previous.map((item) => (item._id === notification._id ? { ...item, isRead: true } : item))
      );
      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (error) {
      console.error("Error marking notification read:", error);
    }
  };

  const markAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((previous) => previous.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error("Error marking all notifications read:", error);
      toast.error("Failed to update notifications");
    }
  };

  return {
    containerRef,
    isOpen,
    close: () => setIsOpen(false),
    toggle,
    notifications,
    unreadCount,
    isLoading,
    markRead,
    markAllRead,
  };
}
