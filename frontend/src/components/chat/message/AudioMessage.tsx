import { useEffect, useRef, useState } from "react";
import { Music, Pause, Play } from "lucide-react";
import { formatClock } from "./messageFormat";

interface AudioMessageProps {
  src: string;
  name: string;
  duration?: number;
  isMe: boolean;
  isVoice: boolean;
}

/** Compact WhatsApp-style audio player for songs and voice notes. */
export function AudioMessage({ src, name, duration, isMe, isVoice }: AudioMessageProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [total, setTotal] = useState(duration ?? 0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const handlers: Record<string, () => void> = {
      timeupdate: () => setCurrent(audio.currentTime),
      loadedmetadata: () => {
        if (Number.isFinite(audio.duration)) setTotal(audio.duration);
      },
      ended: () => {
        setPlaying(false);
        setCurrent(0);
      },
      pause: () => setPlaying(false),
      play: () => {
        setPlaying(true);
        // Only one message plays at a time, like WhatsApp.
        document.querySelectorAll("audio[data-chat-audio]").forEach((other) => {
          if (other !== audio) (other as HTMLAudioElement).pause();
        });
      },
    };
    Object.entries(handlers).forEach(([event, handler]) => audio.addEventListener(event, handler));
    return () => Object.entries(handlers).forEach(([event, handler]) => audio.removeEventListener(event, handler));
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
