import React from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";

import type { AppNotification } from "../../services/notification/notificationService";
import ConnectionRequestActions from "./ConnectionRequestActions";
import NotificationList from "./NotificationList";
import {
  getConnectionId,
  getNotificationTarget,
  getSenderId,
  getUnavailableMessage,
} from "./notificationUtils";
import { useNotifications } from "./useNotifications";

const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    grouped,
    hasMore,
    isLoading,
    isLoadingMore,
    unreadCount,
    error,
    loadMore,
    markRead,
    markAllRead,
    connectionStatuses,
    respondingConnectionId,
    respondToConnection,
  } = useNotifications();

  const handleOpen = async (notification: AppNotification) => {
    await markRead(notification);

    const target = getNotificationTarget(notification);
    if (!target) {
      const message = getUnavailableMessage(notification);
      if (message) toast.error(message);
      return;
    }
    navigate(target.pathname, target.state ? { state: target.state } : undefined);
  };

  const renderAction = (notification: AppNotification) => {
    if (notification.type === "connection_request") {
      const connectionId = getConnectionId(notification);
      if (!connectionId) return null;
      return (
        <ConnectionRequestActions
          status={connectionStatuses[connectionId]}
          isBusy={respondingConnectionId === connectionId}
          onRespond={(accept) => void respondToConnection(notification, accept)}
        />
      );
    }

    if (notification.type === "follow") {
      return (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            const senderId = getSenderId(notification);
            if (senderId) navigate(`/profile/${senderId}`);
          }}
          className="flex-shrink-0 text-xs font-semibold px-4 py-1.5 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
        >
          View
        </button>
      );
    }

    return null;
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-2 pb-10">
      <div className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-background/95 px-4 py-4 backdrop-blur">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold text-foreground [font-family:var(--font-display)]">
            Notifications
          </h1>
          {unreadCount > 0 && (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
              {unreadCount} new
            </span>
          )}
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => void markAllRead()}
            className="rounded-lg px-2 py-1 text-sm font-medium text-primary transition-colors hover:bg-primary/10"
          >
            Mark all read
          </button>
        )}
      </div>

      {error && (
        <div className="mx-4 mt-3 rounded-xl border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </div>
      )}

      <NotificationList
        groups={grouped}
        isLoading={isLoading}
        hasMore={hasMore}
        isLoadingMore={isLoadingMore}
        onLoadMore={loadMore}
        onOpen={(notification) => void handleOpen(notification)}
        renderAction={renderAction}
      />
    </div>
  );
};

export default NotificationsPage;
