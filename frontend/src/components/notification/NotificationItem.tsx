import type { ReactNode } from "react";

import type { AppNotification } from "../../services/notification/notificationService";
import UserAvatar from "../common/UserAvatar";
import ProfileLink from "../common/ProfileLink";
import { cn } from "../../lib/utils";
import { FALLBACK_NOTIFICATION_TYPE, NOTIFICATION_TYPES } from "./notificationTypes";
import {
  getDisplayMessage,
  getPostThumbnail,
  getSenderId,
  getSenderImage,
  getSenderName,
} from "./notificationUtils";

interface NotificationItemProps {
  notification: AppNotification;
  onOpen: (notification: AppNotification) => void;
  /** Rendered on the right when the notification has no post thumbnail. */
  action?: ReactNode;
}

const formatShortDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });

/** One row: avatar with a type badge, message, and a thumbnail or action. */
export function NotificationItem({ notification, onOpen, action }: NotificationItemProps) {
  const { Icon, badgeClassName, iconClassName } = {
    ...FALLBACK_NOTIFICATION_TYPE,
    ...NOTIFICATION_TYPES[notification.type],
  };
  const thumbnail = getPostThumbnail(notification);
  const senderName = getSenderName(notification);
  const senderId = getSenderId(notification);
  // Rows that carry their own action (connections, follows) skip the dot.
  const hasActionType = notification.type.includes("connection") || notification.type === "follow";
  const showUnreadDot = !notification.isRead && !thumbnail && !hasActionType;

  return (
    <div
      onClick={() => onOpen(notification)}
      className={cn(
        "flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60",
        !notification.isRead && "bg-primary/[0.03]"
      )}
    >
      <div className="relative flex-shrink-0">
        <ProfileLink userId={senderId} name={senderName} className="block rounded-full">
          <UserAvatar name={senderName} src={getSenderImage(notification)} className="size-11 ring-1 ring-border" />
        </ProfileLink>
        <span
          className={cn(
            "absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-background flex items-center justify-center",
            badgeClassName
          )}
        >
          <Icon className={cn("w-3.5 h-3.5 text-white", iconClassName)} />
        </span>
      </div>

      <div className="min-w-0 flex-grow">
        <p className="text-sm text-foreground leading-snug">
          <ProfileLink userId={senderId} name={senderName} className="font-semibold">
            {senderName}
          </ProfileLink>{" "}
          <span>{getDisplayMessage(notification)}</span>{" "}
          <span className="text-muted-foreground">{formatShortDate(notification.createdAt)}</span>
        </p>
      </div>

      {thumbnail ? (
        <img
          src={thumbnail}
          alt=""
          className="h-11 w-11 flex-shrink-0 rounded-lg object-cover ring-1 ring-border"
        />
      ) : (
        action
      )}

      {showUnreadDot && <span className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />}
    </div>
  );
}

export default NotificationItem;
