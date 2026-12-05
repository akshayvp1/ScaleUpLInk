import type { AppDispatch } from "../../../redux/app/store";
import { addMessage, markMessageError } from "../../../redux/features/chat/chatSlice";
import type { ChatMessage } from "../../../types/chat/types";
import { socket } from "../../../socket/socket";
import { createTempId, SEND_TIMEOUT_MS } from "../chatUi";
import { createOutbox } from "./outboxStore";

/** What a caller sends; ids, sender and receiver are filled in here. */
export type DirectPayload = Omit<Partial<ChatMessage>, "_id" | "tempId" | "senderId" | "receiverId">;

/** Shared by the chat screen and "share to chat" flows so every DM can be retried the same way. */
export const directOutbox = createOutbox<DirectPayload>();

interface SendDirectOptions {
  dispatch: AppDispatch;
  senderId: string;
  receiverId: string;
  payload: DirectPayload;
  /** Add the optimistic bubble (only when that conversation is open). */
  showOptimistic: boolean;
}

/**
 * Sends a DM over the socket with a unique tempId: optimistic bubble, outbox entry for retry,
 * and a timeout that marks it failed if the server never acknowledges it. Returns the tempId.
 */
export function sendDirectMessage({ dispatch, senderId, receiverId, payload, showOptimistic }: SendDirectOptions): string {
  const tempId = createTempId();
  const text = payload.text ?? "";

  if (showOptimistic) {
    dispatch(
      addMessage({
        ...payload,
        _id: tempId,
        tempId,
        senderId,
        receiverId,
        text,
        type: payload.type ?? "text",
        seen: false,
        createdAt: new Date().toISOString(),
        status: "sending",
      })
    );
  }
  directOutbox.put(tempId, { scope: receiverId, payload });
  socket.emit("send_message", { receiverId, tempId, ...payload, text });
  // No acknowledgement in time (offline, server hiccup): show "Failed" with retry.
  window.setTimeout(() => dispatch(markMessageError(tempId)), SEND_TIMEOUT_MS);
  return tempId;
}

/** Resolves when the server confirms `tempId`, rejects on its error or after the send timeout. */
export function waitForDirectAck(tempId: string): Promise<ChatMessage> {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      window.clearTimeout(timer);
      socket.off("message_sent", onSent);
      socket.off("message_error", onError);
    };
    const onSent = (message: ChatMessage) => {
      if (message.tempId !== tempId) return;
      cleanup();
      directOutbox.settle(tempId);
      resolve(message);
    };
    const onError = (error: { tempId?: string; message?: string }) => {
      if (error.tempId !== tempId) return;
      cleanup();
      reject(new Error(error.message || "Failed to send message"));
    };
    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error("The message could not be sent. Check your connection."));
    }, SEND_TIMEOUT_MS);
    socket.on("message_sent", onSent);
    socket.on("message_error", onError);
  });
}
