import { format } from "date-fns";
import type { ChatMessageType } from "../../../types/chat/types";

/** The message fields `MessageContent` knows how to render (shared by DMs and group messages). */
export interface MessageContentData {
  text: string;
  senderId?: string;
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
  eventId?: string;
  eventTitle?: string;
  eventImage?: string;
  eventStartDate?: string;
  eventStartTime?: string;
  eventVenue?: string;
  eventCity?: string;
}

export const formatSize = (bytes?: number): string => {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

/** m:ss, e.g. 1:05. */
export const formatClock = (seconds?: number) => {
  if (!seconds || !Number.isFinite(seconds)) return "0:00";
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
};

/** Border/background of an embedded card inside a bubble. */
export const cardTone = (isMe: boolean) => (isMe ? "border-white/30 bg-white/10" : "border-border bg-muted/60");
export const linkCardTone = (isMe: boolean) =>
  isMe ? "border-white/30 bg-white/10 hover:bg-white/20" : "border-border bg-muted/60 hover:bg-muted";
export const mutedText = (isMe: boolean) => (isMe ? "text-white/70" : "text-muted-foreground");
export const iconButtonTone = (isMe: boolean) => (isMe ? "hover:bg-white/20" : "hover:bg-accent");

/** "Mon, Mar 4, 2026" for an event start date, or "" when missing or invalid. */
export function eventDateLabel(value?: string | Date): string {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? format(date, "EEE, MMM d, yyyy") : "";
}
