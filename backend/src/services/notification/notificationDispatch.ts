import {
  INotificationRepository,
  NewNotification,
} from "../../repositories/notification/interface/INotificationRepository";
import { IPushService, PushPayload } from "./interface/IPushService";

/** Fields of an in-app notification other than its recipient and sender. */
export type NotificationContent = Omit<NewNotification, "recipient" | "sender">;

export interface NotificationDispatch {
  senderId: string;
  recipientIds: string[];
  notification: NotificationContent;
  push: PushPayload;
  /** Used in the log line when the push fails, e.g. "Like" → "Like push failed:". */
  label: string;
}

/**
 * Stores one in-app notification per recipient, then sends the push
 * notification in the background. Push failures are logged, never thrown.
 */
export const createAndPush = async (
  notificationRepository: Pick<INotificationRepository, "createMany">,
  pushService: IPushService,
  { senderId, recipientIds, notification, push, label }: NotificationDispatch
): Promise<void> => {
  await notificationRepository.createMany(
    recipientIds.map((recipientId) => ({
      recipient: recipientId,
      sender: senderId,
      ...notification,
    }))
  );

  pushService
    .sendToUsers(recipientIds, push)
    .catch((error) => console.error(`${label} push failed:`, error));
};
