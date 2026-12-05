import { useEffect, useRef, useState } from "react";
import { usePlatformSettings } from "../../context/PlatformSettingsContext";
import { ImagePlus, Loader2, RefreshCw } from "lucide-react";
import { toast } from "react-hot-toast";

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Progress } from "../ui/progress";
import storyService from "../../services/story/storyService";
import { getMediaKind, readVideoDuration, uploadMedia, validateMediaFile } from "../../lib/media";
import { getErrorMessage } from "../../lib/apiError";

const MAX_VIDEO_SECONDS = 60;

interface StoryComposerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
}

/** Upload a photo or a video (up to 60s) as a 24-hour story. */
export function StoryComposerDialog({ open, onOpenChange, onCreated }: StoryComposerDialogProps) {
  const input = useRef<HTMLInputElement>(null);
  const uploadLimits = usePlatformSettings().settings.uploads;
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [duration, setDuration] = useState<number | undefined>();
  const [caption, setCaption] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const kind = file ? getMediaKind(file) : null;

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const reset = () => {
    setFile(null);
    setPreview(null);
    setDuration(undefined);
    setCaption("");
    setProgress(null);
    setSubmitting(false);
  };

  const choose = async (chosen?: File) => {
    if (!chosen) return;
    const problem = validateMediaFile(chosen, ["image", "video"], uploadLimits);
    if (problem) {
      toast.error(problem);
      return;
    }
    let seconds: number | undefined;
    if (getMediaKind(chosen) === "video") {
      seconds = await readVideoDuration(chosen);
      if (seconds && seconds > MAX_VIDEO_SECONDS + 0.5) {
        toast.error(`Story videos can be up to ${MAX_VIDEO_SECONDS} seconds long.`);
        return;
      }
    }
    setFile(chosen);
    setDuration(seconds);
    setPreview(URL.createObjectURL(chosen));
  };

  const submit = async () => {
    if (!file || submitting) return;
    setSubmitting(true);
    setProgress(0);
    try {
      const uploaded = await uploadMedia(file, { folder: "scaleuplink/stories", onProgress: setProgress });
      await storyService.create({
        media: uploaded.url,
        mediaType: uploaded.mediaType,
        caption: caption.trim() || undefined,
        duration: uploaded.duration ?? duration,
      });
      toast.success("Story shared");
      reset();
      onOpenChange(false);
      onCreated();
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't share your story"));
      setSubmitting(false);
      setProgress(null);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (submitting) return;
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add to your story</DialogTitle>
          <DialogDescription>Photos and videos (up to 60s) disappear after 24 hours.</DialogDescription>
        </DialogHeader>

        {preview ? (
          <div className="relative mx-auto aspect-[9/16] max-h-[55dvh] overflow-hidden rounded-xl bg-black">
            {kind === "video" ? (
              <video src={preview} className="h-full w-full object-contain" autoPlay muted loop playsInline />
            ) : (
              <img src={preview} alt="Story preview" className="h-full w-full object-contain" />
            )}
            {!submitting && (
              <Button
                size="sm"
                variant="secondary"
                className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full"
                onClick={() => input.current?.click()}
              >
                <RefreshCw /> Change
              </Button>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-border text-muted-foreground transition-colors hover:border-primary/50 hover:bg-primary/5 hover:text-foreground"
          >
            <ImagePlus className="size-10" />
            <span className="text-sm font-medium">Choose a photo or video</span>
          </button>
        )}

        {file && (
          <Input
            value={caption}
            onChange={(event) => setCaption(event.target.value.slice(0, 300))}
            placeholder="Add a caption (optional)"
            disabled={submitting}
          />
        )}

        {progress !== null && (
          <div className="space-y-1">
            <Progress value={progress} />
            <p className="text-xs text-muted-foreground">Uploading… {progress}%</p>
          </div>
        )}

        <DialogFooter>
          <Button onClick={submit} disabled={!file || submitting} className="w-full sm:w-auto">
            {submitting && <Loader2 className="animate-spin" />}
            Share story
          </Button>
        </DialogFooter>

        <input
          ref={input}
          type="file"
          accept="image/*,video/*"
          className="hidden"
          onChange={(event) => {
            void choose(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

export default StoryComposerDialog;
