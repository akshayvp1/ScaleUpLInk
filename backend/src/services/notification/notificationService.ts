import { injectable, inject } from "tsyringe";
import { INotification } from "../../interfaces/INotification";
import NotificationRepository from "../../repositories/notification/notificationRepository";
import DeviceTokenRepository from "../../repositories/notification/deviceTokenRepository";
import PushService from "./pushService";
import { INotificationService } from "./interface/INotificationService";
import { createAndPush, NotificationDispatch } from "./notificationDispatch";

@injectable()
class NotificationService implements INotificationService {
  constructor(
    @inject("NotificationRepository")
    private readonly notificationRepository: NotificationRepository,
    @inject("DeviceTokenRepository")
    private readonly deviceTokenRepository: DeviceTokenRepository,
    @inject("PushService")
    private readonly pushService: PushService
  ) {}

  private dispatch(options: NotificationDispatch): Promise<void> {
    return createAndPush(this.notificationRepository, this.pushService, options);
  }

  async registerDevice(
    userId: string,
    token: string,
    platform: "web" | "android" | "ios"
  ): Promise<void> {
    await this.deviceTokenRepository.upsert(userId, token, platform);
  }

  async unregisterDevice(token: string): Promise<void> {
    await this.deviceTokenRepository.remove(token);
  }

  async getNotifications(userId: string, page = 1, limit = 20): Promise<INotification[]> {
    return this.notificationRepository.getForUser(userId, page, limit);
  }

  async getUnreadCount(userId: string): Promise<number> {
    return this.notificationRepository.getUnreadCount(userId);
  }

  async markAsRead(notificationId: string, userId: string): Promise<INotification | null> {
    return this.notificationRepository.markAsRead(notificationId, userId);
  }

  async markAllAsRead(userId: string): Promise<void> {
    await this.notificationRepository.markAllAsRead(userId);
  }

  // ─── Notify ────────────────────────────────────────────────────────

  async notifyPostShare(senderId: string, recipientIds: string[], postId: string): Promise<void> {
    const targets = Array.from(new Set(recipientIds)).filter((id) => id !== senderId);
    if (!targets.length) return;

    await this.dispatch({
      senderId,
      recipientIds: targets,
      notification: { type: "post_share", post: postId, message: "shared a post with you" },
      push: {
        title: "New share",
        body: "Someone shared a post with you",
        data: { type: "post_share", postId, senderId },
      },
      label: "Post share",
    });
  }

  async notifyLike(senderId: string, recipientId: string, postId: string): Promise<void> {
    if (senderId === recipientId) return;

    await this.dispatch({
      senderId,
      recipientIds: [recipientId],
      notification: { type: "like", post: postId, message: "liked your post" },
      push: {
        title: "New like",
        body: "Someone liked your post",
        data: { type: "like", postId, senderId },
      },
      label: "Like",
    });
  }

  async notifyComment(senderId: string, recipientId: string, postId: string): Promise<void> {
    if (senderId === recipientId) return;

    await this.dispatch({
      senderId,
      recipientIds: [recipientId],
      notification: { type: "comment", post: postId, message: "commented on your post" },
      push: {
        title: "New comment",
        body: "Someone commented on your post",
        data: { type: "comment", postId, senderId },
      },
      label: "Comment",
    });
  }

  async notifyFollow(senderId: string, recipientId: string): Promise<void> {
    if (senderId === recipientId) return;

    await this.dispatch({
      senderId,
      recipientIds: [recipientId],
      notification: { type: "follow", message: "started following you" },
      push: {
        title: "New follower",
        body: "Someone started following you",
        data: { type: "follow", senderId, userId: senderId },
      },
      label: "Follow",
    });
  }

  async notifyConnectionRequest(
    senderId: string,
    recipientId: string,
    connectionId: string
  ): Promise<void> {
    if (senderId === recipientId) return;

    await this.dispatch({
      senderId,
      recipientIds: [recipientId],
      notification: {
        type: "connection_request",
        connection: connectionId,
        message: "sent you a connection request",
      },
      push: {
        title: "New connection request",
        body: "Someone sent you a connection request",
        data: { type: "connection_request", connectionId, senderId, userId: senderId },
      },
      label: "Connection request",
    });
  }

  async notifyConnectionAccepted(
    accepterId: string,
    requesterId: string,
    connectionId: string
  ): Promise<void> {
    if (accepterId === requesterId) return;

    await this.dispatch({
      senderId: accepterId,
      recipientIds: [requesterId],
      notification: {
        type: "connection_accepted",
        connection: connectionId,
        message: "accepted your connection request",
      },
      push: {
        title: "Connection accepted",
        body: "Your connection request was accepted",
        data: {
          type: "connection_accepted",
          connectionId,
          senderId: accepterId,
          userId: accepterId,
        },
      },
      label: "Connection accepted",
    });
  }

  async notifyMessage(
    senderId: string,
    recipientId: string,
    preview: string,
    groupName?: string,
    groupId?: string
  ): Promise<void> {
    if (senderId === recipientId) return;

    const message = (groupName ? `sent a message in ${groupName}` : "sent you a message").slice(0, 300);

    await this.dispatch({
      senderId,
      recipientIds: [recipientId],
      notification: { type: "message", ...(groupId ? { group: groupId } : {}), message },
      push: {
        title: groupName ? `New message in ${groupName}` : "New message",
        body: (preview || message).slice(0, 180),
        data: { type: "message", senderId, ...(groupId ? { groupId } : {}) },
      },
      label: "Message",
    });
  }
}

export default NotificationService;
