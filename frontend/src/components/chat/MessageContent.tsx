import { useEffect, useRef, useState } from "react";
import { Calendar, Download, ExternalLink, FileText, MapPin, Music, Pause, Play, X } from "lucide-react";
import { format } from "date-fns";
import { Link } from "react-router-dom";
import type { ChatMessageType } from "../../types/chat/types";
import {
  downloadAttachment,
  getAttachmentName,
  getFileTypeLabel,
  openAttachment,
} from "../../utils/fileAttachment";

interface MessageContentProps {
  message: {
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
  };
  isMe: boolean;
}

const formatSize = (bytes?: number): string => {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatClock = (seconds?: number) => {
  if (!seconds || !Number.isFinite(seconds)) return "0:00";
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
};

/** Compact WhatsApp-style audio player for songs and voice notes. */
function AudioMessage({ src, name, duration, isMe, isVoice }: { src: string; name: string; duration?: number; isMe: boolean; isVoice: boolean }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [total, setTotal] = useState(duration ?? 0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => setCurrent(audio.currentTime);
    const onMeta = () => {
      if (Number.isFinite(audio.duration)) setTotal(audio.duration);
    };
    const onEnd = () => {
      setPlaying(false);
      setCurrent(0);
    };
    const onPause = () => setPlaying(false);
    const onPlay = () => {
      setPlaying(true);
      // Only one message plays at a time, like WhatsApp.
      document.querySelectorAll("audio[data-chat-audio]").forEach((other) => {
        if (other !== audio) (other as HTMLAudioElement).pause();
      });
    };
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("ended", onEnd);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("play", onPlay);
    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("ended", onEnd);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("play", onPlay);
    };
  }, []);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) void audio.play().catch(() => undefined);
    else audio.pause();
  };

  const percent = total > 0 ? Math.min(100, (current / total) * 100) : 0;

  return (
    <div className="flex w-64 max-w-full items-center gap-3 py-1">
      <audio ref={audioRef} src={src} preload="metadata" data-chat-audio />
      <button
        type="button"
        onClick={toggle}
        className={`flex size-10 shrink-0 items-center justify-center rounded-full ${isMe ? "bg-white/20 hover:bg-white/30" : "bg-primary text-primary-foreground hover:bg-primary/90"}`}
        aria-label={playing ? "Pause" : "Play"}
      >
        {playing ? <Pause className="size-4" /> : <Play className="ml-0.5 size-4" />}
      </button>
      <div className="min-w-0 flex-1">
        {!isVoice && (
          <p className="mb-1 flex items-center gap-1 truncate text-xs font-medium">
            <Music className="size-3 shrink-0" />
            <span className="truncate">{name}</span>
          </p>
        )}
        <input
          type="range"
          min={0}
          max={total || 0}
          step={0.1}
          value={current}
          onChange={(event) => {
            const audio = audioRef.current;
            if (audio) audio.currentTime = Number(event.target.value);
          }}
          className={`h-1 w-full cursor-pointer appearance-none rounded-full ${isMe ? "accent-white" : "accent-primary"}`}
          style={{ background: `linear-gradient(to right, currentColor ${percent}%, rgba(127,127,127,0.3) ${percent}%)` }}
          aria-label="Seek"
        />
        <p className={`mt-1 text-[11px] tabular-nums ${isMe ? "text-white/70" : "text-muted-foreground"}`}>
          {playing || current > 0 ? formatClock(current) : formatClock(total)}
        </p>
      </div>
    </div>
  );
}

/** Full-screen image viewer. */
function ImageLightbox({ src, name, onClose }: { src: string; name: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-black/95" role="dialog" aria-modal="true" aria-label={name} onClick={onClose}>
      <div className="flex items-center justify-between gap-3 p-3 text-white" onClick={(event) => event.stopPropagation()}>
        <p className="min-w-0 truncate text-sm">{name}</p>
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" onClick={() => downloadAttachment(src, name)} className="rounded-full p-2 hover:bg-white/10" aria-label="Download">
            <Download className="size-5" />
          </button>
          <button type="button" onClick={onClose} className="rounded-full p-2 hover:bg-white/10" aria-label="Close">
            <X className="size-5" />
          </button>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center p-2">
        <img src={src} alt={name} className="max-h-full max-w-full object-contain" onClick={(event) => event.stopPropagation()} />
      </div>
    </div>
  );
}

export default function MessageContent({ message, isMe }: MessageContentProps) {
  const type = message.type ?? "text";
  const [lightbox, setLightbox] = useState(false);

  if (type === "sticker") {
    return (
      <div className="flex items-center justify-center px-2 py-1">
        <span className="text-5xl leading-none" role="img" aria-label="Sticker">
          {message.text}
        </span>
      </div>
    );
  }

  if (type === "event" && message.eventId) {
    const eventDate = message.eventStartDate
      ? new Date(message.eventStartDate)
      : null;
    const dateLabel =
      eventDate && !Number.isNaN(eventDate.getTime())
        ? format(eventDate, "EEE, MMM d, yyyy")
        : "";

    return (
      <div className="space-y-1.5">
        <Link
          to={`/events?eventId=${encodeURIComponent(message.eventId)}`}
          className={`block overflow-hidden rounded-lg border transition-colors ${
            isMe
              ? "border-white/30 bg-white/10 hover:bg-white/20"
              : "border-border bg-muted/60 hover:bg-muted"
          }`}
        >
          {message.eventImage && (
            <img
              src={message.eventImage}
              alt=""
              className="max-h-52 w-full object-cover"
            />
          )}
          <div className="space-y-1 p-2.5">
            <p
              className={`text-[10px] font-semibold uppercase tracking-wide ${
                isMe ? "text-white/70" : "text-muted-foreground"
              }`}
            >
              Shared event
            </p>
            <p className="line-clamp-2 text-sm font-semibold">
              {message.eventTitle || "Event"}
            </p>
            <div
              className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] ${
                isMe ? "text-white/80" : "text-muted-foreground"
              }`}
            >
              {dateLabel && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {dateLabel}
                  {message.eventStartTime ? ` · ${message.eventStartTime}` : ""}
                </span>
              )}
              {message.eventVenue && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {[message.eventVenue, message.eventCity]
                    .filter(Boolean)
                    .join(", ")}
                </span>
              )}
            </div>
          </div>
        </Link>
        <Link
          to={`/events?eventId=${encodeURIComponent(message.eventId)}`}
          className={`inline-flex items-center gap-1 text-[11px] font-medium underline-offset-2 hover:underline ${
            isMe ? "text-white/80" : "text-primary"
          }`}
        >
          <ExternalLink className="h-3 w-3" />
          Open event and book tickets
        </Link>
        {message.text && <p className="whitespace-pre-wrap">{message.text}</p>}
      </div>
    );
  }

  if (type === "post" && message.postId) {
    const sharedBy = message.senderId
      ? `?sharedBy=${encodeURIComponent(message.senderId)}`
      : "";

    return (
      <div className="space-y-1.5">
        <Link
          to={`/post/${message.postId}/share${sharedBy}`}
          className={`block overflow-hidden rounded-lg border transition-colors ${
            isMe
              ? "border-white/30 bg-white/10 hover:bg-white/20"
              : "border-border bg-muted/60 hover:bg-muted"
          }`}
        >
          {message.postMedia && (
            <img
              src={message.postMedia}
              alt=""
              className="max-h-52 w-full object-cover"
            />
          )}
          <div className="space-y-0.5 p-2.5">
            <p
              className={`text-[10px] font-semibold uppercase tracking-wide ${
                isMe ? "text-white/70" : "text-muted-foreground"
              }`}
            >
              Shared post
            </p>
            {message.postAuthorName && (
              <p className="text-xs font-semibold">{message.postAuthorName}</p>
            )}
            <p className="line-clamp-3 text-sm">
              {message.postContent || "Tap to view this post"}
            </p>
          </div>
        </Link>
        <Link
          to={`/post/${message.postId}`}
          className={`inline-flex items-center gap-1 text-[11px] font-medium underline-offset-2 hover:underline ${
            isMe ? "text-white/80" : "text-primary"
          }`}
        >
          <ExternalLink className="h-3 w-3" />
          Open original post
        </Link>
        {message.text && (
          <p className="whitespace-pre-wrap">{message.text}</p>
        )}
      </div>
    );
  }

  if (type === "audio" && message.fileUrl) {
    const name = getAttachmentName(message.fileName, "Audio");
    const isVoice = /^voice message/i.test(name);
    return (
      <div className="space-y-1">
        <AudioMessage src={message.fileUrl} name={name} duration={message.duration} isMe={isMe} isVoice={isVoice} />
        {message.text && <p className="whitespace-pre-wrap">{message.text}</p>}
      </div>
    );
  }

  if (type === "image" && message.fileUrl) {
    const imageName = getAttachmentName(message.fileName, "Shared image");

    return (
      <div className="space-y-1.5">
        <button
          type="button"
          onClick={() => setLightbox(true)}
          className="block overflow-hidden rounded-lg"
          aria-label={`Open ${imageName}`}
        >
          <img
            src={message.fileUrl}
            alt={imageName}
            loading="lazy"
            className="max-h-72 w-auto max-w-full object-cover"
          />
        </button>
        {lightbox && <ImageLightbox src={message.fileUrl} name={imageName} onClose={() => setLightbox(false)} />}
        <div className="flex items-center justify-between gap-2">
          <p className="min-w-0 truncate text-[11px] opacity-80">{imageName}</p>
          <button
            type="button"
            onClick={() =>
              downloadAttachment(message.fileUrl as string, imageName)
            }
            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium opacity-80 transition-opacity hover:opacity-100"
            aria-label={`Download ${imageName}`}
          >
            <Download className="h-3 w-3" />
            Download
          </button>
        </div>
        {message.text && (
          <p className="whitespace-pre-wrap">{message.text}</p>
        )}
      </div>
    );
  }

  if (type === "video" && message.fileUrl) {
    const videoName = getAttachmentName(message.fileName, "Shared video");
    const typeLabel = getFileTypeLabel(message.mimeType, videoName);

    return (
      <div className="space-y-1.5">
        <video
          src={message.fileUrl}
          controls
          playsInline
          preload="metadata"
          className="max-h-72 w-full max-w-[300px] rounded-lg bg-black object-contain"
          aria-label={videoName}
        />
        <div
          className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 ${
            isMe ? "border-white/30 bg-white/10" : "border-border bg-muted/60"
          }`}
        >
          <span className="min-w-0">
            <span className="block truncate text-xs font-medium">
              {videoName}
            </span>
            <span
              className={`block text-[11px] ${
                isMe ? "text-white/70" : "text-muted-foreground"
              }`}
            >
              {[typeLabel, formatSize(message.fileSize)]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </span>
          <button
            type="button"
            onClick={() => downloadAttachment(message.fileUrl as string, videoName)}
            className={`inline-flex shrink-0 items-center gap-1 rounded-md p-1.5 text-[11px] font-medium transition-colors ${
              isMe ? "hover:bg-white/20" : "hover:bg-accent"
            }`}
            aria-label={`Download ${videoName}`}
            title="Download"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
        </div>
        {message.text && (
          <p className="whitespace-pre-wrap">{message.text}</p>
        )}
      </div>
    );
  }

  if (type === "file" && message.fileUrl) {
    const fileName = getAttachmentName(message.fileName, "Shared file");
    const typeLabel = getFileTypeLabel(message.mimeType, fileName);

    return (
      <div className="space-y-1.5">
        <div
          className={`flex items-center gap-2.5 rounded-lg border p-2.5 ${
            isMe
              ? "border-white/30 bg-white/10"
              : "border-border bg-muted/60"
          }`}
        >
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
              isMe ? "bg-white/20" : "bg-primary/10 text-primary"
            }`}
          >
            <FileText className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">
              {fileName}
            </span>
            <span
              className={`block text-[11px] ${
                isMe ? "text-white/70" : "text-muted-foreground"
              }`}
            >
              {[typeLabel, formatSize(message.fileSize)]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </span>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => openAttachment(message.fileUrl as string, fileName)}
              className={`rounded-md p-1.5 transition-colors ${
                isMe ? "hover:bg-white/20" : "hover:bg-accent"
              }`}
              aria-label={`Open ${fileName}`}
              title="Open"
            >
              <ExternalLink className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                downloadAttachment(message.fileUrl as string, fileName)
              }
              className={`rounded-md p-1.5 transition-colors ${
                isMe ? "hover:bg-white/20" : "hover:bg-accent"
              }`}
              aria-label={`Download ${fileName}`}
              title="Download"
            >
              <Download className="h-4 w-4" />
            </button>
          </div>
        </div>
        {message.text && (
          <p className="whitespace-pre-wrap">{message.text}</p>
        )}
      </div>
    );
  }

  return <p className="whitespace-pre-wrap">{message.text}</p>;
}
