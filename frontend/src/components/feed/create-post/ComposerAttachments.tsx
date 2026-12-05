import { X } from "lucide-react";

import { Button } from "../../ui/button";
import { Progress } from "../../ui/progress";
import type { MediaKind } from "../../../lib/media";

/** Hashtags detected in the post text. */
export function HashtagChips({ hashtags }: { hashtags: string[] }) {
  if (hashtags.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {hashtags.map((tag) => (
        <span key={tag} className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
          #{tag}
        </span>
      ))}
    </div>
  );
}

interface MediaPreviewProps {
  preview: string | null;
  mediaKind: MediaKind | null;
  progress: number | null;
  submitting: boolean;
  onRemove: () => void;
}

/** Selected image/video preview with a remove button, plus the upload progress bar. */
export function MediaPreview({ preview, mediaKind, progress, submitting, onRemove }: MediaPreviewProps) {
  return (
    <>
      {preview && (
        <div className="relative overflow-hidden rounded-xl border border-border/70 bg-muted">
          {mediaKind === "video" ? (
            <video src={preview} controls playsInline className="max-h-80 w-full bg-black object-contain" />
          ) : (
            <img src={preview} alt="Selected media" className="max-h-80 w-full object-contain" />
          )}
          {!submitting && (
            <Button
              type="button"
              size="icon-sm"
              variant="secondary"
              className="absolute right-2 top-2 rounded-full bg-black/60 text-white hover:bg-black/80"
              onClick={onRemove}
              aria-label="Remove media"
            >
              <X />
            </Button>
          )}
        </div>
      )}

      {progress !== null && (
        <div className="space-y-1">
          <Progress value={progress} />
          <p className="text-xs text-muted-foreground">Uploading… {progress}%</p>
        </div>
      )}
    </>
  );
}
