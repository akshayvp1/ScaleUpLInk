import type { ChatMessagePayload } from "../../interfaces/IMessage";
import type { SocketContext } from "../types";
import { messagePreview, pickClientMessage, savedMessageContent } from "../messagePayload";

type SendGroupMessageData = { groupId: string; tempId: string; senderName?: string } & ChatMessagePayload;

/** Group messages: send, delivery and seen receipts, typing indicators. */
export const registerGroupHandlers = (ctx: SocketContext): void => {
  const { io, socket, userId, userName, groupService, notificationService, presence } = ctx;

  const emitToOtherMembers = (memberIds: string[], event: string, payload: unknown): void => {
    memberIds.forEach((memberId) => {
      if (memberId !== userId) io.to(memberId).emit(event, payload);
    });
  };

  const notifyOfflineMembers = async (
    groupId: string,
    memberIds: string[],
    preview: string
  ): Promise<void> => {
    const group = await groupService.getGroupById(groupId);
    const groupName = group?.name ?? "a group";

    await Promise.all(
      memberIds
        .filter((memberId) => memberId !== userId)
        .map(async (memberId) => {
          if (!(await presence.isUserOnline(memberId))) {
            await notificationService.notifyMessage(userId, memberId, preview, groupName, groupId);
          }
        })
    );
  };

  socket.on("send_group_message", async (data: SendGroupMessageData) => {
    try {
      const saved = await groupService.saveGroupMessage(data.groupId, userId, pickClientMessage(data));
      const memberIds = await groupService.getGroupMemberIds(data.groupId, userId);

      const payload = {
        _id: saved._id.toString(),
        tempId: data.tempId,
        groupId: data.groupId,
        senderId: userId,
        senderName: userName,
        ...savedMessageContent(saved),
        seenBy: [userId],
        createdAt: saved.createdAt,
      };

      emitToOtherMembers(memberIds, "receive_group_message", payload);
      socket.emit("group_message_sent", payload);

      notifyOfflineMembers(data.groupId, memberIds, messagePreview(saved)).catch(
        (notificationError) => console.error("Group notification error:", notificationError)
      );
    } catch (error) {
      console.error("send_group_message error:", error);
      socket.emit("group_message_error", {
        tempId: data.tempId,
        message: error instanceof Error ? error.message : "Failed to send message",
      });
    }
  });

  socket.on("mark_group_seen", async (data: { messageIds: string[]; groupId: string }) => {
    try {
      const memberIds = await groupService.getGroupMemberIds(data.groupId, userId);
      await groupService.markGroupMessagesSeen(data.messageIds, userId);
      emitToOtherMembers(memberIds, "group_messages_seen", {
        messageIds: data.messageIds,
        seenBy: userId,
      });
    } catch (error) {
      console.error("mark_group_seen error:", error);
    }
  });

  socket.on("group_message_delivered", async (data: { messageId?: string }) => {
    try {
      if (!data?.messageId) return;

      const senderId = await groupService.getGroupMessageSenderForRecipient(data.messageId, userId);
      if (senderId && senderId !== userId) {
        io.to(senderId).emit("group_message_delivered", { messageId: data.messageId });
      }
    } catch (error) {
      console.error("group_message_delivered error:", error);
    }
  });

  const relayGroupTyping =
    (event: "group_typing" | "group_stop_typing", withName: boolean) =>
    async (data: { groupId: string }) => {
      try {
        const memberIds = await groupService.getGroupMemberIds(data.groupId, userId);
        emitToOtherMembers(memberIds, event, {
          groupId: data.groupId,
          from: userId,
          ...(withName ? { fromName: userName } : {}),
        });
      } catch (error) {
        console.error(`${event} error:`, error);
      }
    };

  socket.on("group_typing", relayGroupTyping("group_typing", true));
  socket.on("group_stop_typing", relayGroupTyping("group_stop_typing", false));
};
