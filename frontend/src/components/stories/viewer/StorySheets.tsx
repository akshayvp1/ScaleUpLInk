import { Loader2, X } from "lucide-react";

import { Button } from "../../ui/button";
import { UserAvatar } from "../../common/UserAvatar";
import ProfileLink from "../../common/ProfileLink";
import type { StoryViewer as StoryViewerUser } from "../../../types/feed.types";

interface DeleteStorySheetProps {
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/** Inline delete confirmation (Radix dialogs sit below the story overlay). */
export function DeleteStorySheet({ deleting, onCancel, onConfirm }: DeleteStorySheetProps) {
  return (
    <div className="absolute inset-x-0 bottom-0 z-30 space-y-3 rounded-t-2xl bg-card p-5 text-card-foreground">
      <p className="text-base font-semibold">Delete this story?</p>
      <p className="text-sm text-muted-foreground">It will be removed for everyone right away.</p>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel} disabled={deleting}>
          Cancel
        </Button>
        <Button variant="destructive" onClick={onConfirm} disabled={deleting}>
          {deleting && <Loader2 className="animate-spin" />} Delete
        </Button>
      </div>
    </div>
  );
}

/** Bottom sheet listing who viewed the story. */
export function StoryViewersSheet({
  viewers,
  onClose,
  onOpenProfile,
}: {
  viewers: StoryViewerUser[];
  onClose: () => void;
  /** Closes the story viewer before opening a viewer's profile. */
  onOpenProfile?: () => void;
}) {
  return (
    <div className="absolute inset-x-0 bottom-0 z-30 max-h-[60%] overflow-y-auto rounded-t-2xl bg-card p-4 text-card-foreground">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold">Viewed by</p>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close viewers">
          <X />
        </Button>
      </div>
      {viewers.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">No views yet.</p>
      ) : (
        <ul className="space-y-2">
          {viewers.map((viewer) => (
            <li key={viewer._id}>
              <ProfileLink
                userId={viewer._id}
                name={viewer.name}
                onNavigate={onOpenProfile}
                className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-muted hover:no-underline"
              >
                <UserAvatar name={viewer.name} src={viewer.profileImage} className="size-8" />
                <span className="text-sm font-medium">{viewer.name}</span>
              </ProfileLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
