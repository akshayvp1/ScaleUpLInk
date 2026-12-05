import { useCallback, useEffect, useRef, useState } from "react";

import storyService from "../../../services/story/storyService";
import type { StoryGroup } from "../../../types/feed.types";

interface Options {
  groups: StoryGroup[];
  startGroupIndex: number;
  onClose: () => void;
  onViewed: (storyId: string) => void;
  /** Extra reasons to hold playback (an open sheet, a confirmation, ...). */
  held: boolean;
}

/** Story navigation, progress timer, pause state, keyboard and tap/hold controls. */
export function useStoryPlayback({ groups, startGroupIndex, onClose, onViewed, held }: Options) {
  const [groupIndex, setGroupIndex] = useState(startGroupIndex);
  const [storyIndex, setStoryIndex] = useState(() => {
    const firstUnseen = groups[startGroupIndex]?.stories.findIndex((story) => !story.viewed) ?? -1;
    return firstUnseen > 0 ? firstUnseen : 0;
  });
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const holdTimer = useRef<number | null>(null);

  const group = groups[groupIndex];
  const story = group?.stories[storyIndex];
  const isVideo = story?.mediaType === "video";
  const isPaused = paused || held;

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

  return {
    group,
    story,
    groupIndex,
    storyIndex,
    setStoryIndex,
    isVideo,
    isPaused,
    togglePaused: () => setPaused((value) => !value),
    progress,
    setProgress,
    ready,
    setReady,
    videoRef,
    goNext,
    goPrev,
    onPointerDown,
    onPointerUp,
  };
}
