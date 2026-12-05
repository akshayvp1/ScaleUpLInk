import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { Caption } from "./Caption";
import { EventMeta } from "./EventMeta";
import { eventDateLabel, linkCardTone, type MessageContentData } from "./messageFormat";

interface SharedCardProps {
  message: MessageContentData;
  isMe: boolean;
}

function SharedCardShell(props: {
  to: string;
  image?: string;
  label: string;
  bodyClass: string;
  openTo: string;
  openLabel: string;
  isMe: boolean;
  text?: string;
  children: ReactNode;
}) {
  const { to, image, label, bodyClass, openTo, openLabel, isMe, text, children } = props;
  return (
    <div className="space-y-1.5">
      <Link to={to} className={`block overflow-hidden rounded-lg border transition-colors ${linkCardTone(isMe)}`}>
        {image && <img src={image} alt="" className="max-h-52 w-full object-cover" />}
        <div className={`${bodyClass} p-2.5`}>
          <p className={`text-[10px] font-semibold uppercase tracking-wide ${isMe ? "text-white/70" : "text-muted-foreground"}`}>
            {label}
          </p>
          {children}
        </div>
      </Link>
      <Link
        to={openTo}
        className={`inline-flex items-center gap-1 text-[11px] font-medium underline-offset-2 hover:underline ${isMe ? "text-white/80" : "text-primary"}`}
      >
        <ExternalLink className="h-3 w-3" />
        {openLabel}
      </Link>
      <Caption text={text} />
    </div>
  );
}

/** Bookable event card shared in chat. */
export function EventCard({ message, isMe }: SharedCardProps) {
  const eventUrl = `/events?eventId=${encodeURIComponent(message.eventId ?? "")}`;
  const place = message.eventVenue ? [message.eventVenue, message.eventCity].filter(Boolean).join(", ") : "";

  return (
    <SharedCardShell
      to={eventUrl}
      openTo={eventUrl}
      image={message.eventImage}
      label="Shared event"
      bodyClass="space-y-1"
      openLabel="Open event and book tickets"
      isMe={isMe}
      text={message.text}
    >
      <p className="line-clamp-2 text-sm font-semibold">{message.eventTitle || "Event"}</p>
      <EventMeta
        dateLabel={eventDateLabel(message.eventStartDate)}
        startTime={message.eventStartTime}
        place={place}
        className={isMe ? "text-white/80" : "text-muted-foreground"}
      />
    </SharedCardShell>
  );
}

/** Clickable post preview shared in chat. */
export function PostCard({ message, isMe }: SharedCardProps) {
  const sharedBy = message.senderId ? `?sharedBy=${encodeURIComponent(message.senderId)}` : "";

  return (
    <SharedCardShell
      to={`/post/${message.postId}/share${sharedBy}`}
      openTo={`/post/${message.postId}`}
      image={message.postMedia}
      label="Shared post"
      bodyClass="space-y-0.5"
      openLabel="Open original post"
      isMe={isMe}
      text={message.text}
    >
      {message.postAuthorName && <p className="text-xs font-semibold">{message.postAuthorName}</p>}
      <p className="line-clamp-3 text-sm">{message.postContent || "Tap to view this post"}</p>
    </SharedCardShell>
  );
}
