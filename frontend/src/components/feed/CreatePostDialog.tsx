import { useEffect, useRef, useState } from "react";
import { usePlatformSettings } from "../../context/PlatformSettingsContext";
import { ImagePlus, Loader2, Video } from "lucide-react";
import { toast } from "react-hot-toast";

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { Textarea } from "../ui/textarea";
import AiWriteButton from "../ai/AiWriteButton";
import aiService from "../../services/ai/aiService";
import { UserAvatar } from "../common/UserAvatar";
import feedService from "../../services/feed/feedService";
import { useCurrentUser } from "../../hooks/useCurrentUser";
import { getMediaKind, uploadMedia, validateMediaFile, type MediaKind } from "../../lib/media";
import { extractHashtags } from "../../lib/format";
import { getErrorMessage } from "../../lib/apiError";
import { emitAppEvent } from "../../lib/appEvents";
import { HashtagChips, MediaPreview } from "./create-post/ComposerAttachments";

const MAX_LENGTH = 3000;

interface CreatePostDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pre-open the file picker for this media type. */
  initialMedia?: MediaKind | null;
}

/** Composer for text, image and video posts. Hashtags are taken from the text. */
export function CreatePostDialog({ open, onOpenChange, initialMedia = null }: CreatePostDialogProps) {
  const user = useCurrentUser();
  const fileInput = useRef<HTMLInputElement>(null);
  const uploadLimits = usePlatformSettings().settings.uploads;
  const [content, setContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const mediaKind = file ? getMediaKind(file) : null;
  const hashtags = extractHashtags(content);
  const canSubmit = (content.trim().length > 0 || file) && !submitting;

  // Revoke object URLs so previews don't leak memory.
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  useEffect(() => {
    if (open && initialMedia) {
      const timer = window.setTimeout(() => openPicker(initialMedia), 150);
      return () => window.clearTimeout(timer);
    }
  }, [open, initialMedia]);

  const reset = () => {
    setContent("");
    setFile(null);
    setPreview(null);
    setProgress(null);
    setSubmitting(false);
  };

  const close = (next: boolean) => {
    if (submitting) return;
    if (!next) reset();
    onOpenChange(next);
  };

  const openPicker = (kind: MediaKind) => {
    if (!fileInput.current) return;
    fileInput.current.accept = kind === "image" ? "image/*" : "video/*";
    fileInput.current.click();
  };

  const onFileChosen = (chosen: File | undefined) => {
    if (!chosen) return;
    const problem = validateMediaFile(chosen, ["image", "video"], uploadLimits);
    if (problem) {
      toast.error(problem);
      return;
    }
    setFile(chosen);
    setPreview(URL.createObjectURL(chosen));
  };

  const submit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      let media: { url: string; mediaType: MediaKind } | null = null;
      if (file) {
        setProgress(0);
        media = await uploadMedia(file, { folder: "scaleuplink/posts", onProgress: setProgress });
      }

      const post = await feedService.createPost({
        content: content.trim(),
        mediaUrl: media?.url,
        mediaType: media?.mediaType,
        hashtags,
      });

      emitAppEvent("feed:post-created", post);
      toast.success("Your post is live");
      reset();
      onOpenChange(false);
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't publish your post"));
      setSubmitting(false);
      setProgress(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="flex max-h-[92dvh] flex-col gap-0 p-0 sm:max-w-xl">
        <DialogHeader className="border-b border-border/70 px-5 py-4">
          <DialogTitle>Create a post</DialogTitle>
          <DialogDescription className="sr-only">Share an update, photo or video with your network.</DialogDescription>
        </DialogHeader>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div className="flex items-center gap-3">
            <UserAvatar name={user.name} src={user.profileImage} />
            <div>
              <p className="text-sm font-semibold">{user.name}</p>
              <p className="text-xs capitalize text-muted-foreground">Post to everyone · {user.role ?? "member"}</p>
            </div>
          </div>

          <Textarea
            autoFocus
            value={content}
            onChange={(event) => setContent(event.target.value.slice(0, MAX_LENGTH))}
            placeholder="What do you want to talk about? Use #hashtags to reach the right people."
            className="min-h-32 resize-none border-0 bg-transparent px-0 text-base shadow-none focus-visible:ring-0"
            disabled={submitting}
          />

          {!submitting && (
            <AiWriteButton
              feature="postWriter"
              title="Write a post with AI"
              description="Describe your update and pick a tone. You can edit the result before posting."
              promptPlaceholder="e.g. We just closed our pre-seed round and are hiring two engineers"
              withTone
              draft={content}
              generate={({ prompt, tone, draft }) => aiService.writePost({ prompt, tone, draft })}
              onApply={(text) => setContent(text.slice(0, MAX_LENGTH))}
            />
          )}

          <HashtagChips hashtags={hashtags} />

          <MediaPreview
            preview={preview}
            mediaKind={mediaKind}
            progress={progress}
            submitting={submitting}
            onRemove={() => {
              setFile(null);
              setPreview(null);
            }}
          />
        </div>

        <DialogFooter className="flex-row items-center justify-between border-t border-border/70 px-5 py-3 sm:justify-between">
          <div className="flex items-center gap-1">
            <Button type="button" variant="ghost" size="icon" onClick={() => openPicker("image")} disabled={submitting} aria-label="Add photo">
              <ImagePlus className="text-sky-600" />
            </Button>
            <Button type="button" variant="ghost" size="icon" onClick={() => openPicker("video")} disabled={submitting} aria-label="Add video">
              <Video className="text-emerald-600" />
            </Button>
            <span className="ml-2 text-xs text-muted-foreground">
              {content.length}/{MAX_LENGTH}
            </span>
          </div>
          <Button type="button" className="rounded-full px-5" onClick={submit} disabled={!canSubmit}>
            {submitting && <Loader2 className="animate-spin" />}
            Post
          </Button>
        </DialogFooter>

        <input
          ref={fileInput}
          type="file"
          className="hidden"
          onChange={(event) => {
            onFileChosen(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

export default CreatePostDialog;
