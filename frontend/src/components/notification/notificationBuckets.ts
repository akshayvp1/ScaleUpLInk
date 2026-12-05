import type { AppNotification } from "../../services/notification/notificationService";

const DAY_MS = 1000 * 60 * 60 * 24;

export const BUCKET_ORDER = ["Today", "Yesterday", "This Week", "This Month", "Earlier"] as const;

export type NotificationBucket = (typeof BUCKET_ORDER)[number];

/** Which date section a notification belongs to. */
export function bucketOf(dateString: string, now: Date = new Date()): NotificationBucket {
  const date = new Date(dateString);
  const differenceDays = (now.getTime() - date.getTime()) / DAY_MS;

  if (differenceDays < 1 && date.getDate() === now.getDate()) return "Today";
  if (differenceDays < 2) return "Yesterday";
  if (differenceDays < 7) return "This Week";
  if (differenceDays < 30) return "This Month";
  return "Earlier";
}

export interface NotificationGroup {
  bucket: NotificationBucket;
  items: AppNotification[];
}

/** Groups notifications into date sections, in display order. */
export function groupByBucket(notifications: AppNotification[]): NotificationGroup[] {
  const map = new Map<NotificationBucket, AppNotification[]>();

  for (const notification of notifications) {
    const bucket = bucketOf(notification.createdAt);
    const items = map.get(bucket) ?? [];
    items.push(notification);
    map.set(bucket, items);
  }

  return BUCKET_ORDER.filter((bucket) => map.has(bucket)).map((bucket) => ({
    bucket,
    items: map.get(bucket)!,
  }));
}
