import type { RefObject } from "react";
import { Loader2 } from "lucide-react";

import type { StoryItem } from "../../../types/feed.types";

interface StoryMediaProps {
  story: StoryItem;
  authorName: string;
  videoRef: RefObject<HTMLVideoElement | null>;
  muted: boolean;
  ready: boolean;
  onReady: () => void;
  onProgress: (progress: number) => void;
  onDone: () => void;
}

/** The story image or video, plus a spinner until it has loaded. */
export function StoryMedia({ story, authorName, videoRef, muted, ready, onReady, onProgress, onDone }: StoryMediaProps) {
  return (
    <>
      {story.mediaType === "video" ? (
        <video
          key={story._id}
          ref={videoRef}
          src={story.media}
          className="absolute inset-0 h-full w-full object-contain"
          playsInline
          autoPlay
          muted={muted}
          onLoadedData={onReady}
          onTimeUpdate={(event) => {
            const video = event.currentTarget;
            if (video.duration) onProgress(video.currentTime / video.duration);
          }}
          onEnded={onDone}
          onError={onDone}
        />
      ) : (
        <img
          key={story._id}
          src={story.media}
          alt={story.caption || `${authorName}'s story`}
          className="absolute inset-0 h-full w-full object-contain"
          onLoad={onReady}
          onError={onDone}
        />
      )}

      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Loader2 className="size-8 animate-spin text-white/70" />
        </div>
      )}
    </>
  );
}
