import type { ChatMessagePayload } from "../../interfaces/IMessage";
import type { SocketContext } from "../types";
import { messagePreview, pickClientMessage, savedMessageContent } from "../messagePayload";

type SendMessageData = { receiverId: string; tempId: string } & ChatMessagePayload;

const sendErrorMessage = (error: unknown): string => {
  if (error instanceof Error && error.message === "NOT_CONNECTED") {
    return "You can only message people you are connected with.";
  }
  return error instanceof Error ? error.message : "Failed to send message";
};

/** Direct messages: send, delivery and seen receipts, typing indicators. */
export const registerChatHandlers = (ctx: SocketContext): void => {
  const { io, socket, userId, chatService, connectionService, notificationService, presence } = ctx;

  socket.on("send_message", async (data: SendMessageData) => {
    try {
      if (!data?.receiverId || data.receiverId === userId) {
        throw new Error("Invalid receiver");
      }

      const saved = await chatService.saveMessage(userId, data.receiverId, pickClientMessage(data));

      const payload = {
        _id: saved._id.toString(),
        tempId: data.tempId,
        senderId: userId,
        receiverId: data.receiverId,
        ...savedMessageContent(saved),
        seen: false,
        createdAt: saved.createdAt,
      };

      io.to(data.receiverId).emit("receive_message", payload);
      socket.emit("message_sent", payload);

      void (async () => {
        try {
          if (!(await presence.isUserOnline(data.receiverId))) {
            await notificationService.notifyMessage(userId, data.receiverId, messagePreview(saved));
          }
        } catch (notificationError) {
          console.error("DM notification error:", notificationError);
        }
      })();
    } catch (error) {
      console.error("send_message error:", error instanceof Error ? error.message : error);
      socket.emit("message_error", { tempId: data?.tempId, message: sendErrorMessage(error) });
    }
  });

  socket.on("mark_seen", async (data: { messageIds: string[]; senderId?: string }) => {
    try {
      const senderIds = await chatService.markSeen(data.messageIds, userId);
      senderIds.forEach((senderId) => {
        io.to(senderId).emit("messages_seen", { messageIds: data.messageIds });
      });
    } catch (error) {
      console.error("mark_seen error:", error);
    }
  });

  socket.on("message_delivered", async (data: { messageId?: string }) => {
    try {
      if (!data?.messageId) return;

      const senderId = await chatService.getMessageSenderForRecipient(data.messageId, userId);
      if (senderId && senderId !== userId) {
        io.to(senderId).emit("message_delivered", { messageId: data.messageId });
      }
    } catch (error) {
      console.error("message_delivered error:", error);
    }
  });

  const relayTyping = (event: "typing" | "stop_typing") => async (data: { to: string }) => {
    if (!data?.to || data.to === userId) return;

    try {
      if (!(await connectionService.areConnected(userId, data.to))) return;
      io.to(data.to).emit(event, { from: userId });
    } catch {
      // Ignore invalid recipients.
    }
  };

  socket.on("typing", relayTyping("typing"));
  socket.on("stop_typing", relayTyping("stop_typing"));
};
