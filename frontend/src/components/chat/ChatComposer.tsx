import { useEffect, useRef, useState } from "react";
import {
  FileText,
  Image as ImageIcon,
  Loader2,
  Mic,
  Music,
  Plus,
  Send,
  Share2,
  Smile,
  Sticker,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "react-hot-toast";

import { Button } from "../../components/ui/button";
import SharePostModal from "./SharePostModal";
import EmojiPicker from "./EmojiPicker";
import type { SharedPostPayload } from "../../types/chat/types";
import { usePlatformSettings } from "../../context/PlatformSettingsContext";
import { formatFileSize, isUploadConfigured, uploadAttachment, validateAttachment } from "../../lib/media";
import { cn } from "../../lib/utils";

const STICKERS = ["👍", "👏", "🎉", "🚀", "🔥", "💯", "🙌", "🤝", "😎", "🤩", "😍", "🥳", "💪", "🙏", "✨", "⭐"];

const DOCUMENT_ACCEPT = ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,.rar,.7z,.rtf,.odt,.ods,.odp,.key,.pages,.numbers";
const MAX_VOICE_SECONDS = 5 * 60;

export interface ChatAttachmentPayload {
  type: "image" | "video" | "audio" | "file";
  fileUrl: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  duration?: number;
}

interface PendingUpload {
  id: string;
  name: string;
  size: number;
  progress: number;
  controller: AbortController;
}

interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onSendSticker: (sticker: string) => void;
  onSendAttachment: (payload: ChatAttachmentPayload) => void;
  onSendPost?: (post: SharedPostPayload) => void;
  /** Quick replies (e.g. AI suggestions) shown above the input. */
  suggestions?: string[];
  onPickSuggestion?: (text: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

const formatClock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

function pickRecorderMime(): string {
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  if (typeof MediaRecorder === "undefined") return "";
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
}

/** WhatsApp-style composer: attachments (photos, videos, documents, audio), voice notes, emoji and stickers. */
export default function ChatComposer({
  value,
  onChange,
  onSend,
  onSendSticker,
  onSendAttachment,
  onSendPost,
  suggestions,
  onPickSuggestion,
  placeholder = "Message",
  disabled = false,
}: ChatComposerProps) {
  const { settings } = usePlatformSettings();
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const documentInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [panel, setPanel] = useState<"emoji" | "sticker" | "attach" | null>(null);
  const [showSharePost, setShowSharePost] = useState(false);
  const [uploads, setUploads] = useState<PendingUpload[]>([]);

  // Voice notes
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const discardRef = useRef(false);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [value]);

  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(() => {
      const seconds = (Date.now() - startedAtRef.current) / 1000;
      setElapsed(seconds);
      if (seconds >= MAX_VOICE_SECONDS) recorderRef.current?.stop();
    }, 250);
    return () => window.clearInterval(timer);
  }, [recording]);

  // Stop the microphone and any uploads when the composer goes away.
  useEffect(
    () => () => {
      discardRef.current = true;
      recorderRef.current?.stream.getTracks().forEach((track) => track.stop());
      if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    },
    []
  );

  const upload = async (file: File, duration?: number) => {
    const problem = validateAttachment(file, settings.uploads);
    if (problem) {
      toast.error(problem);
      return;
    }
    if (!isUploadConfigured) {
      toast.error("File sharing isn't set up yet. Please contact support.");
      return;
    }

    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const controller = new AbortController();
    setUploads((list) => [...list, { id, name: file.name, size: file.size, progress: 0, controller }]);

    try {
      const uploaded = await uploadAttachment(file, {
        folder: "chat",
        signal: controller.signal,
        onProgress: (progress) => setUploads((list) => list.map((item) => (item.id === id ? { ...item, progress } : item))),
      });
      onSendAttachment({
        type: uploaded.kind,
        fileUrl: uploaded.url,
        fileName: uploaded.fileName,
        fileSize: uploaded.fileSize,
        mimeType: uploaded.mimeType,
        duration: duration ?? uploaded.duration,
      });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        toast.error(error instanceof Error ? error.message : "Upload failed");
      }
    } finally {
      setUploads((list) => list.filter((item) => item.id !== id));
    }
  };

  const handleFiles = (files: FileList | null) => {
    setPanel(null);
    Array.from(files ?? [])
      .slice(0, 10)
      .forEach((file) => void upload(file));
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast.error("Voice messages aren't supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = pickRecorderMime();
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      discardRef.current = false;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        setRecording(false);
        const seconds = (Date.now() - startedAtRef.current) / 1000;
        if (discardRef.current || seconds < 1) return;
        const type = recorder.mimeType || mimeType || "audio/webm";
        const extension = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
        const file = new File(chunksRef.current, `Voice message ${new Date().toLocaleTimeString()}.${extension}`, { type });
        void upload(file, Math.round(seconds));
      };
      recorderRef.current = recorder;
      startedAtRef.current = Date.now();
      setElapsed(0);
      recorder.start(250);
      setRecording(true);
      setPanel(null);
    } catch {
      toast.error("Allow microphone access to record a voice message.");
    }
  };

  const stopRecording = (discard: boolean) => {
    discardRef.current = discard;
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  };

  const canSend = Boolean(value.trim());
  const busy = disabled;

  const attachOptions = [
    { label: "Photos & videos", icon: ImageIcon, tone: "bg-violet-500", onClick: () => mediaInputRef.current?.click() },
    { label: "Document", icon: FileText, tone: "bg-blue-500", onClick: () => documentInputRef.current?.click() },
    { label: "Audio", icon: Music, tone: "bg-orange-500", onClick: () => audioInputRef.current?.click() },
    ...(onSendPost
      ? [{ label: "Post", icon: Share2, tone: "bg-emerald-500", onClick: () => { setPanel(null); setShowSharePost(true); } }]
      : []),
  ];

  return (
    <div className="shrink-0 border-t border-border/70 bg-card px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 sm:px-4">
      <input ref={mediaInputRef} type="file" multiple hidden accept="image/*,video/*" onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }} />
      <input ref={documentInputRef} type="file" multiple hidden accept={DOCUMENT_ACCEPT} onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }} />
      <input ref={audioInputRef} type="file" multiple hidden accept="audio/*" onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }} />

      {uploads.length > 0 && (
        <ul className="mb-2 space-y-1.5">
          {uploads.map((item) => (
            <li key={item.id} className="flex items-center gap-3 rounded-xl bg-muted px-3 py-2">
              <Loader2 className="size-4 shrink-0 animate-spin text-primary" />
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-2 text-xs">
                  <span className="truncate font-medium">{item.name}</span>
                  <span className="shrink-0 text-muted-foreground">
                    {item.progress}% · {formatFileSize(item.size)}
                  </span>
                </div>
                <div className="mt-1 h-1 overflow-hidden rounded-full bg-background">
                  <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${item.progress}%` }} />
                </div>
              </div>
              <button
                type="button"
                className="rounded-full p-1 text-muted-foreground hover:bg-background hover:text-foreground"
                aria-label={`Cancel upload of ${item.name}`}
                onClick={() => item.controller.abort()}
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {suggestions && suggestions.length > 0 && !recording && (
        <div className="mb-2 flex gap-2 overflow-x-auto pb-0.5" aria-label="Suggested replies">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => onPickSuggestion?.(suggestion)}
              className="shrink-0 rounded-full border border-primary/30 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      <div className="relative flex items-end gap-1.5">
        {recording ? (
          <div className="flex h-11 flex-1 items-center gap-3 rounded-3xl bg-muted px-3">
            <button
              type="button"
              onClick={() => stopRecording(true)}
              className="rounded-full p-1.5 text-destructive hover:bg-destructive/10"
              aria-label="Delete voice message"
            >
              <Trash2 className="size-5" />
            </button>
            <span className="size-2.5 animate-pulse rounded-full bg-destructive" aria-hidden />
            <span className="font-mono text-sm tabular-nums">{formatClock(elapsed)}</span>
            <span className="truncate text-sm text-muted-foreground">Recording…</span>
          </div>
        ) : (
          <>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={cn("size-11 shrink-0 rounded-full text-muted-foreground transition-transform", panel === "attach" && "rotate-45 text-foreground")}
              onClick={() => setPanel(panel === "attach" ? null : "attach")}
              disabled={busy}
              aria-label="Attach"
              aria-expanded={panel === "attach"}
            >
              <Plus className="size-5" />
            </Button>

            <div className="flex min-h-11 flex-1 items-end rounded-3xl bg-muted pr-1">
              <textarea
                ref={textareaRef}
                rows={1}
                placeholder={placeholder}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    if (canSend) onSend();
                  }
                }}
                className="max-h-[140px] min-w-0 flex-1 resize-none bg-transparent px-4 py-3 text-base leading-5 outline-none placeholder:text-muted-foreground sm:text-sm"
                disabled={busy}
                aria-label="Message"
              />
              <button
                type="button"
                onClick={() => setPanel(panel === "emoji" ? null : "emoji")}
                className="mb-1.5 rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
                aria-label="Insert emoji"
              >
                <Smile className="size-5" />
              </button>
              <button
                type="button"
                onClick={() => setPanel(panel === "sticker" ? null : "sticker")}
                className="mb-1.5 rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
                aria-label="Send a sticker"
              >
                <Sticker className="size-5" />
              </button>
            </div>
          </>
        )}

        {canSend && !recording ? (
          <Button type="button" onClick={onSend} disabled={busy} className="size-11 shrink-0 rounded-full p-0" aria-label="Send message">
            <Send className="size-5" />
          </Button>
        ) : recording ? (
          <Button type="button" onClick={() => stopRecording(false)} className="size-11 shrink-0 rounded-full p-0" aria-label="Send voice message">
            <Send className="size-5" />
          </Button>
        ) : (
          <Button
            type="button"
            onClick={() => void startRecording()}
            disabled={busy}
            className="size-11 shrink-0 rounded-full p-0"
            aria-label="Record voice message"
          >
            <Mic className="size-5" />
          </Button>
        )}

        {panel === "attach" && (
          <div className="absolute bottom-full left-0 z-30 mb-2 grid grid-cols-4 gap-3 rounded-2xl border border-border bg-card p-4 shadow-float sm:gap-4">
            {attachOptions.map((option) => (
              <button
                key={option.label}
                type="button"
                onClick={option.onClick}
                className="flex w-16 flex-col items-center gap-1.5 text-center text-xs font-medium"
              >
                <span className={cn("flex size-12 items-center justify-center rounded-full text-white shadow-sm", option.tone)}>
                  <option.icon className="size-5" />
                </span>
                {option.label}
              </button>
            ))}
          </div>
        )}

        {(panel === "emoji" || panel === "sticker") && (
          <div
            className={cn(
              "absolute bottom-full right-0 z-30 mb-2 max-w-[calc(100vw-1rem)] rounded-2xl border border-border bg-card p-3 shadow-float",
              panel === "sticker" && "w-64"
            )}
          >
            <div className="mb-2 flex items-center justify-between gap-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {panel === "emoji" ? "Emojis" : "Stickers"}
              </p>
              <button type="button" onClick={() => setPanel(null)} className="text-xs text-muted-foreground hover:text-foreground">
                Close
              </button>
            </div>

            {panel === "emoji" ? (
              <EmojiPicker onSelect={(emoji) => onChange(`${value}${emoji}`)} />
            ) : (
              <div className="grid max-h-48 grid-cols-4 gap-1 overflow-y-auto">
                {STICKERS.map((sticker) => (
                  <button
                    key={sticker}
                    type="button"
                    className="rounded-xl p-2 text-3xl transition-colors hover:bg-accent"
                    onClick={() => {
                      onSendSticker(sticker);
                      setPanel(null);
                    }}
                  >
                    {sticker}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {showSharePost && onSendPost && (
        <SharePostModal
          onClose={() => setShowSharePost(false)}
          onSelect={(post) => {
            onSendPost(post);
            setShowSharePost(false);
          }}
        />
      )}
    </div>
  );
}
