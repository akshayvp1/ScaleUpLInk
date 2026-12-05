import { Bell, Check, Heart, MessageCircle, Share2, UserPlus, type LucideIcon } from "lucide-react";

import type { NotificationType } from "../../services/notification/notificationService";

/** Where opening a notification of this type navigates. */
export type NotificationTargetKind = "profile" | "chat" | "post" | "share";

export interface NotificationTypeConfig {
  label: string;
  Icon: LucideIcon;
  /** Extra classes for the badge icon (e.g. filled hearts). */
  iconClassName?: string;
  /** Background of the small badge on the avatar. */
  badgeClassName: string;
  target: NotificationTargetKind;
  /** Toast shown when the target is missing; omitted = fail silently. */
  unavailableMessage?: string;
}

const PROFILE_UNAVAILABLE = "User profile is unavailable.";
const POST_UNAVAILABLE = "This post is no longer available.";

export const NOTIFICATION_TYPES: Record<NotificationType, NotificationTypeConfig> = {
  like: {
    label: "liked your post",
    Icon: Heart,
    iconClassName: "fill-white",
    badgeClassName: "bg-destructive",
    target: "post",
    unavailableMessage: POST_UNAVAILABLE,
  },
  comment: {
    label: "commented on your post",
    Icon: MessageCircle,
    iconClassName: "fill-white",
    badgeClassName: "bg-primary",
    target: "post",
    unavailableMessage: POST_UNAVAILABLE,
  },
  follow: {
    label: "started following you",
    Icon: UserPlus,
    badgeClassName: "bg-primary",
    target: "profile",
  },
  post_share: {
    label: "shared a post with you",
    Icon: Share2,
    badgeClassName: "bg-primary",
    target: "share",
    unavailableMessage: POST_UNAVAILABLE,
  },
  connection_request: {
    label: "sent you a connection request",
    Icon: UserPlus,
    badgeClassName: "bg-success",
    target: "profile",
    unavailableMessage: PROFILE_UNAVAILABLE,
  },
  connection_accepted: {
    label: "accepted your connection request",
    Icon: Check,
    badgeClassName: "bg-success",
    target: "profile",
    unavailableMessage: PROFILE_UNAVAILABLE,
  },
  message: {
    label: "sent you a message",
    Icon: MessageCircle,
    badgeClassName: "bg-primary",
    target: "chat",
  },
};

/** Used for any type the backend adds before the frontend knows about it. */
export const FALLBACK_NOTIFICATION_TYPE: Pick<NotificationTypeConfig, "Icon" | "badgeClassName"> = {
  Icon: Bell,
  badgeClassName: "bg-muted-foreground",
};
