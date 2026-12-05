import { Bell } from "lucide-react";

import type { AppNotification } from "../../../services/notification/notificationService";
import UserAvatar from "../../common/UserAvatar";
import { cn } from "../../../lib/utils";
import { getSenderImage, getSenderName } from "../notificationUtils";

interface NotificationBellPanelProps {
  notifications: AppNotification[];
  unreadCount: number;
  isLoading: boolean;
  onOpen: (notification: AppNotification) => void;
  onMarkAllRead: () => void;
}

function BellEmptyState() {
  return (
    <div className="px-6 py-10 text-center">
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Bell className="h-5 w-5" />
      </div>
      <p className="text-sm font-medium text-foreground">You're all caught up</p>
      <p className="mt-1 text-xs text-muted-foreground">No notifications yet.</p>
    </div>
  );
}

function BellItem({ notification, onOpen }: { notification: AppNotification; onOpen: () => void }) {
  const senderName = getSenderName(notification);
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60",
        !notification.isRead && "bg-primary/[0.04]"
      )}
    >
      <UserAvatar
        name={senderName}
        src={getSenderImage(notification)}
        className="size-9 flex-shrink-0 ring-1 ring-border"
      />
      <div className="min-w-0 flex-grow">
        <p className="text-sm text-foreground">
          <span className="font-semibold">{senderName}</span>{" "}
          <span className="text-muted-foreground">{notification.message}</span>
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {new Date(notification.createdAt).toLocaleString()}
        </p>
      </div>
      {!notification.isRead && (
        <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-primary" />
      )}
    </button>
  );
}

/** Dropdown body of the header bell. */
export function NotificationBellPanel({
  notifications,
  unreadCount,
  isLoading,
  onOpen,
  onMarkAllRead,
}: NotificationBellPanelProps) {
  return (
    <div className="fixed inset-x-3 top-16 z-[100] max-h-[calc(100dvh-5rem)] overflow-hidden rounded-2xl border border-border bg-card shadow-float sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80 sm:max-w-[90vw]">
      <div className="flex items-center justify-between border-b border-border bg-card px-4 py-3">
        <p className="text-sm font-semibold text-foreground">Notifications</p>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="rounded-md px-2 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
          >
            Mark all read
          </button>
        )}
      </div>

      <div className="max-h-[calc(100dvh-9rem)] divide-y divide-border/60 overflow-y-auto sm:max-h-96">
        {isLoading && notifications.length === 0 ? (
          <div className="flex justify-center py-10">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-muted border-t-primary" />
          </div>
        ) : notifications.length === 0 ? (
          <BellEmptyState />
        ) : (
          notifications.map((notification) => (
            <BellItem
              key={notification._id}
              notification={notification}
              onOpen={() => onOpen(notification)}
            />
          ))
        )}
      </div>
    </div>
  );
}

export default NotificationBellPanel;
