import { api } from "../../utils/axiosInterceptor";

export interface NotificationSender {
  _id: string;
  name: string;
  profileImage?: string;
}

export interface NotificationPost {
  _id: string;
  content?: string;
  media?: string[];
}

export type NotificationType =
  | "post_share"
  | "like"
  | "comment"
  | "follow"
  | "connection_request"
  | "connection_accepted"
  | "message";

export interface AppNotification {
  _id: string;
  recipient: string;
  sender: NotificationSender | string;
  type: NotificationType;
  post?: NotificationPost | string;
  connection?: string;
  group?: string | { _id: string; name?: string };
  message: string;
  isRead: boolean;
  createdAt: string;
}

interface GetNotificationsResult {
  notifications: AppNotification[];
  unreadCount: number;
}

export type ConnectionStatus = "none" | "pending" | "accepted" | "rejected";

export interface ConnectionStatusResult {
  status: ConnectionStatus;
  connectionId?: string;
  isRequester?: boolean;
}

/** Logs a failed request with context, then rethrows it to the caller. */
const fail = (context: string, error: unknown): never => {
  console.error(`Error ${context}:`, error);
  throw error;
};

class NotificationService {
  async getNotifications(page: number = 1, limit: number = 20): Promise<GetNotificationsResult> {
    try {
      const response = await api.shared.get(`/notifications?page=${page}&limit=${limit}`);
      return {
        notifications: response.data.notifications || [],
        unreadCount: response.data.unreadCount || 0,
      };
    } catch (error) {
      return fail("fetching notifications", error);
    }
  }

  async getConnectionStatus(userId: string): Promise<ConnectionStatusResult> {
    try {
      const response = await api.shared.get(`/connections/status/${encodeURIComponent(userId)}`);
      const data = response.data?.data || {};
      const connectionId =
        data.connectionId && typeof data.connectionId === "object"
          ? data.connectionId._id
          : data.connectionId;

      return { status: data.status || "none", connectionId, isRequester: data.isRequester };
    } catch (error) {
      return fail("fetching connection status", error);
    }
  }

  async markAsRead(notificationId: string): Promise<void> {
    try {
      await api.shared.patch(`/notifications/${notificationId}/read`);
    } catch (error) {
      fail("marking notification as read", error);
    }
  }

  async markAllAsRead(): Promise<void> {
    try {
      await api.shared.post("/notifications/read-all");
    } catch (error) {
      fail("marking all notifications as read", error);
    }
  }

  async registerDevice(token: string, platform: "web" | "android" | "ios"): Promise<void> {
    try {
      await api.shared.post("/notifications/register-device", { token, platform });
    } catch (error) {
      fail("registering device for push", error);
    }
  }

  /** Best effort: a failed unregister is logged, never thrown. */
  async unregisterDevice(token: string): Promise<void> {
    try {
      await api.shared.delete(`/notifications/unregister-device/${encodeURIComponent(token)}`);
    } catch (error) {
      console.error("Error unregistering device:", error);
    }
  }
}

export default new NotificationService();
