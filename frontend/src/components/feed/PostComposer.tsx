import { useState, type ReactNode } from "react";
import { ImagePlus, PenSquare, Video } from "lucide-react";

import { Card } from "../ui/card";
import { UserAvatar } from "../common/UserAvatar";
import { CreatePostDialog } from "./CreatePostDialog";
import { useCurrentUser } from "../../hooks/useCurrentUser";
import type { MediaKind } from "../../lib/media";

/** The "Start a post" card at the top of the feed. */
export function PostComposer() {
  const user = useCurrentUser();
  const [open, setOpen] = useState(false);
  const [initialMedia, setInitialMedia] = useState<MediaKind | null>(null);

  const start = (media: MediaKind | null) => {
    setInitialMedia(media);
    setOpen(true);
  };

  return (
    <>
      <Card className="gap-3 rounded-2xl border-border/70 p-4 shadow-soft">
        <div className="flex items-center gap-3">
          <UserAvatar name={user.name} src={user.profileImage} className="size-11" />
          <button
            type="button"
            onClick={() => start(null)}
            className="h-11 flex-1 rounded-full border border-border bg-muted/40 px-4 text-left text-sm text-muted-foreground transition-colors hover:bg-muted"
          >
            Start a post, share your pitch or ask for advice…
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1">
          <ComposerAction icon={<ImagePlus className="text-sky-600" />} label="Photo" onClick={() => start("image")} />
          <ComposerAction icon={<Video className="text-emerald-600" />} label="Video" onClick={() => start("video")} />
          <ComposerAction icon={<PenSquare className="text-amber-600" />} label="Write" onClick={() => start(null)} />
        </div>
      </Card>

      <CreatePostDialog open={open} onOpenChange={setOpen} initialMedia={initialMedia} />
    </>
  );
}

function ComposerAction({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-10 items-center justify-center gap-2 rounded-lg text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground [&_svg]:size-5"
    >
      {icon}
      {label}
    </button>
  );
}

export default PostComposer;
