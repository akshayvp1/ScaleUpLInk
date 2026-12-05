import type { ReactNode } from "react";
import { AlertCircle, Check, CheckCheck, Clock } from "lucide-react";
import MessageContent from "../MessageContent";
import type { MessageContentData } from "../message/messageFormat";

export interface BubbleMessage extends MessageContentData {
  createdAt: string;
  status?: "sending" | "sent" | "error";
  delivered?: boolean;
}

interface MessageBubbleProps {
  message: BubbleMessage;
  isMe: boolean;
  /** Read by the other side (DM) or by at least one other member (group). */
  read: boolean;
  /** Avatar shown next to other people's messages. */
  avatar?: ReactNode;
  /** Sender name above other people's messages (groups). */
  senderLabel?: ReactNode;
  variant?: "direct" | "group";
}

function ReadTicks({ message, read }: { message: BubbleMessage; read: boolean }) {
  if (message.status === "sending") return <Clock className="h-3.5 w-3.5" aria-label="Sending" />;
  if (message.status === "error") return <AlertCircle className="h-3.5 w-3.5" aria-label="Failed" />;
  if (read) return <CheckCheck className="h-3.5 w-3.5 text-sky-300" aria-label="Read" />;
  if (message.delivered) return <CheckCheck className="h-3.5 w-3.5" aria-label="Delivered" />;
  return <Check className="h-3.5 w-3.5" aria-label="Sent" />;
}

/** One chat bubble: content, time and (for my messages) sending/sent/delivered/read ticks. */
export function MessageBubble({ message, isMe, read, avatar, senderLabel, variant = "direct" }: MessageBubbleProps) {
  const metaTone = variant === "direct" ? "text-primary-foreground/80" : "text-primary-foreground/70";
  const mineTone = variant === "direct" ? "rounded-br-sm text-white shadow-sm" : "rounded-br-sm text-white";

  return (
    <div className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
      {!isMe && avatar && <div className="mr-2 mt-auto">{avatar}</div>}
      <div
        className={`max-w-[75%] break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed [overflow-wrap:anywhere] ${
          isMe ? mineTone : "rounded-bl-sm border border-border/70 bg-card text-foreground shadow-sm"
        } ${message.status === "error" ? "opacity-50" : ""}`}
        style={isMe ? { backgroundColor: "var(--primary)" } : {}}
      >
        {!isMe && senderLabel}
        <MessageContent message={message} isMe={isMe} />
        <div className={`flex items-center gap-1 mt-1 ${isMe ? "justify-end" : "justify-start"}`}>
          <span className={`text-[10px] ${isMe ? metaTone : "text-muted-foreground"}`}>
            {new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </span>
          {isMe && (
            <span className={metaTone}>
              <ReadTicks message={message} read={read} />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
