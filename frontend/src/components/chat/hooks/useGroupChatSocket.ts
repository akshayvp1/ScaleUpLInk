import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { useAppDispatch } from "../../../redux/hooks";
import {
  addGroupMessage,
  markGroupMessageError,
  markGroupMessagesSeen,
  replaceGroupMessage,
} from "../../../redux/features/chat/groupSlice";
import type { GroupMessage } from "../../../types/chat/types";
import { socket } from "../../../socket/socket";
import { groupOutbox } from "../outbox/groupOutbox";

function typingLabel(names: string[]): string | null {
  if (names.length === 1) return `${names[0]} is typing...`;
  if (names.length > 1) return `${names.join(", ")} are typing...`;
  return null;
}

/**
 * Joins the group's socket room and keeps Redux in sync with its live events
 * (new messages, confirmations, errors, seen receipts). Returns who is typing.
 */
export function useGroupChatSocket(groupId: string, currentUserId: string) {
  const dispatch = useAppDispatch();
  const [typingUsers, setTypingUsers] = useState<Map<string, string>>(new Map());

  useEffect(() => {
    if (!currentUserId || !groupId) return;

    socket.emit("join_groups", [groupId]);

    function onReceiveGroupMessage(payload: GroupMessage) {
      if (payload.groupId !== groupId) return;
      dispatch(addGroupMessage({ ...payload, status: "sent" }));
      socket.emit("mark_group_seen", { messageIds: [payload._id], groupId: payload.groupId });
    }

    function onGroupMessageSent(payload: GroupMessage) {
      groupOutbox.settle(payload.tempId);
      dispatch(replaceGroupMessage({ ...payload, status: "sent" }));
    }

    function onGroupMessagesSeen({ messageIds, seenBy }: { messageIds: string[]; seenBy: string }) {
      dispatch(markGroupMessagesSeen({ messageIds, userId: seenBy }));
    }

    function onGroupMessageError({ tempId, message }: { tempId: string; message?: string }) {
      dispatch(markGroupMessageError(tempId));
      if (message) toast.error(message);
    }

    function onGroupTyping({ from, fromName, groupId: target }: { from: string; fromName: string; groupId: string }) {
      if (target !== groupId) return;
      setTypingUsers((prev) => new Map(prev).set(from, fromName));
    }

    function onGroupStopTyping({ from, groupId: target }: { from: string; groupId: string }) {
      if (target !== groupId) return;
      setTypingUsers((prev) => {
        const next = new Map(prev);
        next.delete(from);
        return next;
      });
    }

    const handlers = {
      receive_group_message: onReceiveGroupMessage,
      group_message_sent: onGroupMessageSent,
      group_messages_seen: onGroupMessagesSeen,
      group_message_error: onGroupMessageError,
      group_typing: onGroupTyping,
      group_stop_typing: onGroupStopTyping,
    } as const;
    Object.entries(handlers).forEach(([event, handler]) => socket.on(event, handler));
    return () => {
      Object.entries(handlers).forEach(([event, handler]) => socket.off(event, handler));
    };
  }, [currentUserId, groupId, dispatch]);

  return typingLabel(Array.from(typingUsers.values()).filter(Boolean));
}
