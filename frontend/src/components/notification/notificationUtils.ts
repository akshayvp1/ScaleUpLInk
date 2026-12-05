import type { AppNotification } from "../../services/notification/notificationService";
import { NOTIFICATION_TYPES } from "./notificationTypes";

/** Reads an id from a raw id string or a populated `{ _id }` document. */
export function getId(value: unknown): string | undefined {
  if (!value) return undefined;
  if (typeof value === "string") return value;
  if (typeof value === "object" && "_id" in value) {
    return String((value as { _id?: unknown })._id ?? "") || undefined;
  }
  return undefined;
}

export const getSenderId = (notification: AppNotification) => getId(notification.sender);
export const getPostId = (notification: AppNotification) => getId(notification.post);
export const getGroupId = (notification: AppNotification) => getId(notification.group);
export const getConnectionId = (notification: AppNotification) => getId(notification.connection);

export const getSenderName = (notification: AppNotification): string =>
  typeof notification.sender === "object" ? notification.sender.name : "Someone";

export const getSenderImage = (notification: AppNotification): string | undefined =>
  typeof notification.sender === "object" ? notification.sender.profileImage : undefined;

export const getPostThumbnail = (notification: AppNotification): string | undefined =>
  notification.post && typeof notification.post === "object"
    ? notification.post.media?.[0]
    : undefined;

export interface NotificationTarget {
  pathname: string;
  state?: { scrollToComments?: boolean };
}

/** Where opening a notification should take the user, or null when the target is gone. */
export function getNotificationTarget(notification: AppNotification): NotificationTarget | null {
  const senderId = getSenderId(notification);
  const kind = NOTIFICATION_TYPES[notification.type]?.target ?? "post";

  if (kind === "chat") {
    const groupId = getGroupId(notification);
    if (groupId) return { pathname: `/chat?groupId=${encodeURIComponent(groupId)}` };
    if (senderId) return { pathname: `/chat?userId=${encodeURIComponent(senderId)}` };
    return { pathname: "/chat" };
  }

  if (kind === "profile") {
    return senderId ? { pathname: `/profile/${senderId}` } : null;
  }

  const postId = getPostId(notification);
  if (!postId) return null;

  if (kind === "share") {
    const query = senderId ? `?sharedBy=${encodeURIComponent(senderId)}` : "";
    return { pathname: `/post/${postId}/share${query}` };
  }

  return { pathname: `/post/${postId}`, state: { scrollToComments: true } };
}

/** Text shown when a notification's target no longer exists (undefined = stay silent). */
export function getUnavailableMessage(notification: AppNotification): string | undefined {
  const config = NOTIFICATION_TYPES[notification.type];
  return config ? config.unavailableMessage : "This post is no longer available.";
}

export const getDisplayMessage = (notification: AppNotification): string =>
  NOTIFICATION_TYPES[notification.type]?.label ?? (notification.message || "sent you a notification");
