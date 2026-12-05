import type { AppDispatch } from "../../../redux/app/store";
import { addGroupMessage, markGroupMessageError } from "../../../redux/features/chat/groupSlice";
import type { GroupMessage } from "../../../types/chat/types";
import { socket } from "../../../socket/socket";
import { createTempId, SEND_TIMEOUT_MS } from "../chatUi";
import { createOutbox } from "./outboxStore";

/** What a caller sends; ids and sender are filled in here. */
export type GroupPayload = Omit<Partial<GroupMessage>, "_id" | "tempId" | "groupId" | "senderId" | "senderName">;

export const groupOutbox = createOutbox<GroupPayload>();

interface SendGroupOptions {
  dispatch: AppDispatch;
  groupId: string;
  senderId: string;
  senderName: string;
  payload: GroupPayload;
}

/** Group counterpart of `sendDirectMessage`: optimistic bubble, outbox entry and send timeout. */
export function sendGroupMessage({ dispatch, groupId, senderId, senderName, payload }: SendGroupOptions): string {
  const tempId = createTempId();
  const text = payload.text ?? "";

  dispatch(
    addGroupMessage({
      ...payload,
      _id: tempId,
      tempId,
      groupId,
      senderId,
      senderName,
      text,
      type: payload.type ?? "text",
      seenBy: [senderId],
      createdAt: new Date().toISOString(),
      status: "sending",
    })
  );
  socket.emit("send_group_message", { groupId, senderId, senderName, tempId, ...payload, text });
  groupOutbox.put(tempId, { scope: groupId, payload });
  window.setTimeout(() => dispatch(markGroupMessageError(tempId)), SEND_TIMEOUT_MS);
  return tempId;
}
