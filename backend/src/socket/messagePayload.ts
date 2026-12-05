import type { ChatEventPreview, ChatMessagePayload, ChatMessageType } from "../interfaces/IMessage";

/** The fields shared by saved direct and group messages. */
export interface SavedChatMessage extends ChatEventPreview {
  _id: { toString(): string };
  text?: string;
  type?: ChatMessageType;
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  duration?: number;
  postId?: string;
  postContent?: string;
  postMedia?: string;
  postAuthorName?: string;
  createdAt: Date;
}

/** Only the message fields a client is allowed to supply. */
export const pickClientMessage = (data: ChatMessagePayload): ChatMessagePayload => ({
  text: data.text,
  type: data.type,
  fileUrl: data.fileUrl,
  fileName: data.fileName,
  fileSize: data.fileSize,
  mimeType: data.mimeType,
  duration: data.duration,
  postId: data.postId,
  eventId: data.eventId,
});

/** Content fields of a saved message as sent back to clients. */
export const savedMessageContent = (saved: SavedChatMessage) => ({
  text: saved.text,
  type: saved.type ?? "text",
  fileUrl: saved.fileUrl,
  fileName: saved.fileName,
  fileSize: saved.fileSize,
  mimeType: saved.mimeType,
  duration: saved.duration,
  postId: saved.postId,
  postContent: saved.postContent,
  postMedia: saved.postMedia,
  postAuthorName: saved.postAuthorName,
  eventId: saved.eventId,
  eventTitle: saved.eventTitle,
  eventImage: saved.eventImage,
  eventStartDate: saved.eventStartDate,
  eventStartTime: saved.eventStartTime,
  eventVenue: saved.eventVenue,
  eventCity: saved.eventCity,
});

/** Short text used in offline notifications. */
export const messagePreview = (saved: SavedChatMessage): string => {
  if (saved.type === "post") return "shared a post";
  if (saved.type === "event") return "shared an event";
  return (saved.text ?? "").slice(0, 120);
};
