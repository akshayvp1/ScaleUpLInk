import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Eye, Loader2, Pause, Play, Trash2, Volume2, VolumeX, X } from "lucide-react";
import { toast } from "react-hot-toast";

import { Button } from "../ui/button";
import { UserAvatar } from "../common/UserAvatar";
import storyService from "../../services/story/storyService";
import type { StoryGroup, StoryViewer as StoryViewerUser } from "../../types/feed.types";
import { getErrorMessage } from "../../lib/apiError";
import { timeAgo } from "../../lib/format";
import { cn } from "../../lib/utils";

interface StoryViewerProps {
  groups: StoryGroup[];
  startGroupIndex: number;
  onClose: () => void;
  onViewed: (storyId: string) => void;
  onDeleted: (storyId: string) => void;
}

/**
 * Full-screen story player. Images play for their duration, videos for their
 * real length. Tap the left/right side to go back/forward, hold to pause.
 */
export function StoryViewer({ groups, startGroupIndex, onClose, onViewed, onDeleted }: StoryViewerProps) {
  const [groupIndex, setGroupIndex] = useState(startGroupIndex);
  const [storyIndex, setStoryIndex] = useState(() => {
    const firstUnseen = groups[startGroupIndex]?.stories.findIndex((story) => !story.viewed) ?? -1;
    return firstUnseen > 0 ? firstUnseen : 0;
  });
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [muted, setMuted] = useState(true);
  const [viewers, setViewers] = useState<StoryViewerUser[] | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const holdTimer = useRef<number | null>(null);

  const group = groups[groupIndex];
  const story = group?.stories[storyIndex];
  const isVideo = story?.mediaType === "video";
  const isPaused = paused || viewers !== null || confirmDelete;

  const goNext = useCallback(() => {
    if (!group) return;
    if (storyIndex < group.stories.length - 1) {
      setStoryIndex((index) => index + 1);
    } else if (groupIndex < groups.length - 1) {
      setGroupIndex((index) => index + 1);
      setStoryIndex(0);
    } else {
      onClose();
    }
  }, [group, groupIndex, groups.length, onClose, storyIndex]);

  const goPrev = useCallback(() => {
    if (storyIndex > 0) {
      setStoryIndex((index) => index - 1);
    } else if (groupIndex > 0) {
      const previous = groups[groupIndex - 1];
      setGroupIndex((index) => index - 1);
      setStoryIndex(Math.max(0, (previous?.stories.length ?? 1) - 1));
    }
  }, [groupIndex, groups, storyIndex]);

  // Reset per story + mark it viewed.
  useEffect(() => {
    setProgress(0);
    setReady(false);
    setViewers(null);
    if (story && !group?.isOwn && !story.viewed) {
      onViewed(story._id);
      storyService.markViewed(story._id).catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story?._id]);

  // Image timer (videos report progress from the element itself).
  useEffect(() => {
    if (!story || isVideo || !ready || isPaused) return;
    const total = Math.max(1, story.duration) * 1000;
    let last = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const delta = now - last;
      last = now;
      setProgress((value) => {
        const next = value + delta / total;
        if (next >= 1) {
          window.setTimeout(goNext, 0);
          return 1;
        }
        return next;
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [story, isVideo, ready, isPaused, goNext]);

  // Keep the video element in sync with the paused state.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isVideo) return;
    if (isPaused) video.pause();
    else void video.play().catch(() => undefined);
  }, [isPaused, isVideo, story?._id]);

  // Keyboard controls + lock background scroll.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") goNext();
      else if (event.key === "ArrowLeft") goPrev();
      else if (event.key === "Escape") onClose();
      else if (event.key === " ") setPaused((value) => !value);
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [goNext, goPrev, onClose]);

  if (!group || !story) return null;

  const openViewers = async () => {
    setViewers([]);
    try {
      setViewers(await storyService.getViewers(story._id));
    } catch (error) {
      toast.error(getErrorMessage(error));
      setViewers(null);
    }
  };

  const deleteStory = async () => {
    setDeleting(true);
    try {
      await storyService.remove(story._id);
      toast.success("Story deleted");
      setConfirmDelete(false);
      onDeleted(story._id);
      if (group.stories.length <= 1) onClose();
      else if (storyIndex >= group.stories.length - 1) setStoryIndex((index) => Math.max(0, index - 1));
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  // Tap = navigate, press-and-hold = pause.
  const onPointerDown = () => {
    holdTimer.current = window.setTimeout(() => {
      holdTimer.current = null;
      setPaused(true);
    }, 220);
  };
  const onPointerUp = (side: "left" | "right") => {
    if (holdTimer.current) {
      window.clearTimeout(holdTimer.current);
      holdTimer.current = null;
      if (side === "left") goPrev();
      else goNext();
    } else {
      setPaused(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95" role="dialog" aria-modal="true" aria-label={`${group.user.name}'s story`}>
      {/* Desktop arrows */}
      <Button
        variant="ghost"
        size="icon-lg"
        className="absolute left-4 hidden rounded-full bg-white/10 text-white hover:bg-white/20 hover:text-white disabled:opacity-20 md:flex"
        onClick={goPrev}
        disabled={groupIndex === 0 && storyIndex === 0}
        aria-label="Previous story"
      >
        <ChevronLeft />
      </Button>
      <Button
        variant="ghost"
        size="icon-lg"
        className="absolute right-4 hidden rounded-full bg-white/10 text-white hover:bg-white/20 hover:text-white md:flex"
        onClick={goNext}
        aria-label="Next story"
      >
        <ChevronRight />
      </Button>

      <div className="relative h-full w-full overflow-hidden bg-black md:h-[min(92dvh,860px)] md:w-auto md:aspect-[9/16] md:rounded-2xl">
        {/* Media */}
        {isVideo ? (
          <video
            key={story._id}
            ref={videoRef}
            src={story.media}
            className="absolute inset-0 h-full w-full object-contain"
            playsInline
            autoPlay
            muted={muted}
            onLoadedData={() => setReady(true)}
            onTimeUpdate={(event) => {
              const video = event.currentTarget;
              if (video.duration) setProgress(video.currentTime / video.duration);
            }}
            onEnded={goNext}
            onError={goNext}
          />
        ) : (
          <img
            key={story._id}
            src={story.media}
            alt={story.caption || `${group.user.name}'s story`}
            className="absolute inset-0 h-full w-full object-contain"
            onLoad={() => setReady(true)}
            onError={goNext}
          />
        )}

        {!ready && (
          <div className="absolute inset-0 flex items-center justify-center">
            <Loader2 className="size-8 animate-spin text-white/70" />
          </div>
        )}

        {/* Tap zones */}
        <div className="absolute inset-0 z-10 flex">
          <button type="button" aria-label="Previous" className="h-full w-1/3" onPointerDown={onPointerDown} onPointerUp={() => onPointerUp("left")} />
          <button type="button" aria-label="Next" className="h-full w-2/3" onPointerDown={onPointerDown} onPointerUp={() => onPointerUp("right")} />
        </div>

        {/* Top: progress + header */}
        <div className="absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/70 to-transparent px-3 pb-6 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div className="flex gap-1">
            {group.stories.map((item, index) => (
              <div key={item._id} className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/30">
                <div
                  className="h-full bg-white"
                  style={{ width: `${index < storyIndex ? 100 : index === storyIndex ? Math.min(100, progress * 100) : 0}%` }}
                />
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <UserAvatar name={group.user.name} src={group.user.profileImage} className="size-8 ring-1 ring-white/40" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{group.isOwn ? "Your story" : group.user.name}</p>
              <p className="text-[11px] text-white/70">{timeAgo(story.createdAt)}</p>
            </div>
            {isVideo && (
              <IconButton label={muted ? "Unmute" : "Mute"} onClick={() => setMuted((value) => !value)}>
                {muted ? <VolumeX /> : <Volume2 />}
              </IconButton>
            )}
            <IconButton label={isPaused ? "Play" : "Pause"} onClick={() => setPaused((value) => !value)}>
              {isPaused ? <Play /> : <Pause />}
            </IconButton>
            <IconButton label="Close" onClick={onClose}>
              <X />
            </IconButton>
          </div>
        </div>

        {/* Bottom: caption + owner tools */}
        <div className="absolute inset-x-0 bottom-0 z-20 space-y-3 bg-gradient-to-t from-black/80 to-transparent px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-10">
          {story.caption && <p className="whitespace-pre-wrap text-center text-sm text-white">{story.caption}</p>}
          {group.isOwn && (
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={openViewers}
                className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/25"
              >
                <Eye className="size-4" /> {story.viewerCount} {story.viewerCount === 1 ? "view" : "views"}
              </button>
              <IconButton label="Delete story" onClick={() => setConfirmDelete(true)}>
                <Trash2 />
              </IconButton>
            </div>
          )}
        </div>

        {/* Delete confirmation (inline: Radix dialogs sit below this overlay) */}
        {confirmDelete && (
          <div className="absolute inset-x-0 bottom-0 z-30 space-y-3 rounded-t-2xl bg-card p-5 text-card-foreground">
            <p className="text-base font-semibold">Delete this story?</p>
            <p className="text-sm text-muted-foreground">It will be removed for everyone right away.</p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirmDelete(false)} disabled={deleting}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={deleteStory} disabled={deleting}>
                {deleting && <Loader2 className="animate-spin" />} Delete
              </Button>
            </div>
          </div>
        )}

        {/* Viewers sheet */}
        {viewers !== null && (
          <div className="absolute inset-x-0 bottom-0 z-30 max-h-[60%] overflow-y-auto rounded-t-2xl bg-card p-4 text-card-foreground">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold">Viewed by</p>
              <Button variant="ghost" size="icon-sm" onClick={() => setViewers(null)} aria-label="Close viewers">
                <X />
              </Button>
            </div>
            {viewers.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">No views yet.</p>
            ) : (
              <ul className="space-y-2">
                {viewers.map((viewer) => (
                  <li key={viewer._id} className="flex items-center gap-3">
                    <UserAvatar name={viewer.name} src={viewer.profileImage} className="size-8" />
                    <span className="text-sm">{viewer.name}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

    </div>,
    document.body
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn("flex size-9 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 [&_svg]:size-5")}
    >
      {children}
    </button>
  );
}

export default StoryViewer;
