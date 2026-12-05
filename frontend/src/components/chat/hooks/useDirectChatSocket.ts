import { useEffect, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import { useAppDispatch } from "../../../redux/hooks";
import {
  addMessage,
  incrementContactUnread,
  markMessageDelivered,
  markMessageError,
  markMessagesSeen,
  replaceMessage,
  resetContactUnread,
} from "../../../redux/features/chat/chatSlice";
import { incrementGroupUnread, markGroupMessageDelivered } from "../../../redux/features/chat/groupSlice";
import type { ChatMessage } from "../../../types/chat/types";
import { connectSocket, socket } from "../../../socket/socket";
import { directOutbox } from "../outbox/directOutbox";

interface UseDirectChatSocketOptions {
  currentUserId: string;
  authToken: string;
  selectedContactId: string | null;
  selectedGroupId: string | null;
}

/**
 * Connects the socket for the chat screen and handles DM events (messages, receipts, errors),
 * unread counters, presence and the open contact's typing state.
 */
export function useDirectChatSocket({ currentUserId, authToken, selectedContactId, selectedGroupId }: UseDirectChatSocketOptions) {
  const dispatch = useAppDispatch();
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  const [isTyping, setIsTyping] = useState(false);
  const contactRef = useRef(selectedContactId);
  const groupRef = useRef(selectedGroupId);

  useEffect(() => {
    contactRef.current = selectedContactId;
  }, [selectedContactId]);

  useEffect(() => {
    groupRef.current = selectedGroupId;
  }, [selectedGroupId]);

  useEffect(() => {
    if (!currentUserId || !authToken) return;
    connectSocket(authToken);

    const handlers = {
      message_sent: (payload: ChatMessage) => {
        directOutbox.settle(payload.tempId);
        dispatch(replaceMessage({ ...payload, status: "sent" }));
      },
      receive_message: (payload: ChatMessage) => {
        if (payload.senderId === currentUserId) return;
        if (contactRef.current !== payload.senderId) {
          dispatch(incrementContactUnread(payload.senderId));
          return;
        }
        dispatch(addMessage({ ...payload, status: "sent" }));
        dispatch(resetContactUnread(payload.senderId));
        socket.emit("mark_seen", { messageIds: [payload._id], senderId: payload.senderId });
      },
      receive_group_message: (payload: { groupId: string; senderId?: string }) => {
        if (payload.senderId === currentUserId) return;
        if (groupRef.current !== payload.groupId) dispatch(incrementGroupUnread(payload.groupId));
      },
      messages_seen: ({ messageIds }: { messageIds: string[] }) => dispatch(markMessagesSeen(messageIds)),
      message_delivered: ({ messageId }: { messageId?: string }) => {
        if (messageId) dispatch(markMessageDelivered(messageId));
      },
      group_message_delivered: ({ messageId }: { messageId?: string }) => {
        if (messageId) dispatch(markGroupMessageDelivered(messageId));
      },
      user_status: ({ userId, online }: { userId: string; online: boolean }) =>
        setOnlineUsers((prev) => {
          const next = new Set(prev);
          if (online) next.add(userId);
          else next.delete(userId);
          return next;
        }),
      online_users: (userIds: string[]) => setOnlineUsers(new Set(userIds)),
      typing: ({ from }: { from: string }) => {
        if (contactRef.current === from) setIsTyping(true);
      },
      stop_typing: ({ from }: { from: string }) => {
        if (contactRef.current === from) setIsTyping(false);
      },
      message_error: ({ tempId, message }: { tempId: string; message?: string }) => {
        dispatch(markMessageError(tempId));
        if (message) toast.error(message);
      },
    };

    Object.entries(handlers).forEach(([event, handler]) => socket.on(event, handler));
    socket.emit("get_online_users");
    return () => {
      Object.entries(handlers).forEach(([event, handler]) => socket.off(event, handler));
    };
  }, [currentUserId, authToken, dispatch]);

  return { onlineUsers, isTyping, setIsTyping };
}
