// ─── CHANGED ────────────────────────────────────────────────────────────────
// 1. No changes needed to logic — this file was already correct
// 2. Confirmed: no `any` types present
// 3. Tokens are in HttpOnly cookies — axiosInstance sends them automatically
//    via `withCredentials: true`; this service never touches tokens directly
// ─────────────────────────────────────────────────────────────────────────────

import {api} from "../../utils/axiosInterceptor";
import type { UserList, ChatMessage } from "../../types/chat/types";

const API_BASE_URL = "/api/user";

interface ServiceResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  /** For paged history: true when older messages exist. */
  hasMore?: boolean;
}

const chatService = {
  async getUsers(): Promise<ServiceResponse<UserList[]>> {
    try {
      const response = await api.shared.get(`/users-list`);
      return {
        success: true,
        data: response.data.users,
      };
    } catch {
      return {
        success: false,
        message: "Failed to fetch users",
      };
    }
  },

  /** Newest page of the conversation, or the page before `before` (ISO date). */
  async getMessages(receiverId: string, before?: string, signal?: AbortSignal): Promise<ServiceResponse<ChatMessage[]>> {
    try {
      const response = await api.chat.get(`/messages/${receiverId}`, { params: before ? { before } : undefined, signal });
      return {
        success: true,
        data: response.data.data,
        hasMore: Boolean(response.data.hasMore),
      };
    } catch {
      return {
        success: false,
        message: "Failed to fetch messages",
      };
    }
  },

  async logout(): Promise<void> {
    try {
      await api.shared.post(`${API_BASE_URL}/logout`);
      window.location.href = "/login";
    } catch (error) {
      console.error("Logout failed:", error);
    }
  },
};

export default chatService;