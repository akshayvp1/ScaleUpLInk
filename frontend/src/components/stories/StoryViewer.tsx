import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Eye, Trash2 } from "lucide-react";
import { toast } from "react-hot-toast";

import { Button } from "../ui/button";
import storyService from "../../services/story/storyService";
import type { StoryGroup, StoryViewer as StoryViewerUser } from "../../types/feed.types";
import { getErrorMessage } from "../../lib/apiError";
import { useStoryPlayback } from "./viewer/useStoryPlayback";
import { StoryMedia } from "./viewer/StoryMedia";
import { IconButton, StoryTopBar } from "./viewer/StoryTopBar";
import { DeleteStorySheet, StoryViewersSheet } from "./viewer/StorySheets";

interface StoryViewerProps {
  groups: StoryGroup[];
  startGroupIndex: number;
  onClose: () => void;
  onViewed: (storyId: string) => void;
  onDeleted: (storyId: string) => void;
}

const NAV_BUTTON = "absolute hidden rounded-full bg-white/10 text-white hover:bg-white/20 hover:text-white md:flex";

/**
 * Full-screen story player. Images play for their duration, videos for their
 * real length. Tap the left/right side to go back/forward, hold to pause.
 */
export function StoryViewer({ groups, startGroupIndex, onClose, onViewed, onDeleted }: StoryViewerProps) {
  const [muted, setMuted] = useState(true);
  const [viewers, setViewers] = useState<StoryViewerUser[] | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const player = useStoryPlayback({
    groups,
    startGroupIndex,
    onClose,
    onViewed,
    held: viewers !== null || confirmDelete,
  });
  const { group, story, storyIndex, goNext, goPrev } = player;

  // The viewers sheet belongs to one story.
  useEffect(() => setViewers(null), [story?._id]);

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
      else if (storyIndex >= group.stories.length - 1) player.setStoryIndex((index) => Math.max(0, index - 1));
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95" role="dialog" aria-modal="true" aria-label={`${group.user.name}'s story`}>
      {/* Desktop arrows */}
      <Button
        variant="ghost"
        size="icon-lg"
        className={`${NAV_BUTTON} left-4 disabled:opacity-20`}
        onClick={goPrev}
        disabled={player.groupIndex === 0 && storyIndex === 0}
        aria-label="Previous story"
      >
        <ChevronLeft />
      </Button>
      <Button variant="ghost" size="icon-lg" className={`${NAV_BUTTON} right-4`} onClick={goNext} aria-label="Next story">
        <ChevronRight />
      </Button>

      <div className="relative h-full w-full overflow-hidden bg-black md:h-[min(92dvh,860px)] md:w-auto md:aspect-[9/16] md:rounded-2xl">
        <StoryMedia
          story={story}
          authorName={group.user.name}
          videoRef={player.videoRef}
          muted={muted}
          ready={player.ready}
          onReady={() => player.setReady(true)}
          onProgress={player.setProgress}
          onDone={goNext}
        />

        {/* Tap zones */}
        <div className="absolute inset-0 z-10 flex">
          <button type="button" aria-label="Previous" className="h-full w-1/3" onPointerDown={player.onPointerDown} onPointerUp={() => player.onPointerUp("left")} />
          <button type="button" aria-label="Next" className="h-full w-2/3" onPointerDown={player.onPointerDown} onPointerUp={() => player.onPointerUp("right")} />
        </div>

        <StoryTopBar
          group={group}
          storyIndex={storyIndex}
          progress={player.progress}
          createdAt={story.createdAt}
          isVideo={player.isVideo}
          muted={muted}
          onToggleMuted={() => setMuted((value) => !value)}
          isPaused={player.isPaused}
          onTogglePaused={player.togglePaused}
          onClose={onClose}
        />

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

        {confirmDelete && (
          <DeleteStorySheet deleting={deleting} onCancel={() => setConfirmDelete(false)} onConfirm={deleteStory} />
        )}
        {viewers !== null && <StoryViewersSheet viewers={viewers} onClose={() => setViewers(null)} onOpenProfile={onClose} />}
      </div>
    </div>,
    document.body
  );
}

export default StoryViewer;
