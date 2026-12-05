import { useState } from "react";
import { Eye, Film, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Skeleton } from "../../components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../components/ui/dialog";
import { PageHeader } from "../../components/common/PageHeader";
import { UserAvatar } from "../../components/common/UserAvatar";
import { ConfirmDialog } from "../../components/common/ConfirmDialog";
import { DataState, PaginationBar } from "../../components/admin/shared/AdminUI";
import adminService, { type AdminStory } from "../../services/admin/adminService";
import { useAdminList } from "../../hooks/useAdminList";
import { getErrorMessage } from "../../lib/apiError";
import { timeAgo } from "../../lib/format";

const hoursLeft = (expiresAt: string) => Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 3_600_000));

const StoryManagement = () => {
  const list = useAdminList(adminService.listStories, { limit: 24 });
  const [previewing, setPreviewing] = useState<AdminStory | null>(null);
  const [deleting, setDeleting] = useState<AdminStory | null>(null);
  const [busy, setBusy] = useState(false);

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await adminService.deleteStory(deleting._id);
      list.removeItem((item) => item._id === deleting._id);
      if (previewing?._id === deleting._id) setPreviewing(null);
      toast.success("Story removed");
      setDeleting(null);
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't remove the story."));
    } finally {
      setBusy(false);
    }
  };

  const skeleton = (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      {Array.from({ length: 12 }).map((_, index) => (
        <Skeleton key={index} className="aspect-[9/16] rounded-xl" />
      ))}
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <PageHeader
        title="Stories"
        description={`Active stories across the platform (${list.total.toLocaleString()}). Stories expire automatically after 24 hours.`}
      />

      <DataState
        loading={list.loading}
        error={list.error}
        isEmpty={list.items.length === 0}
        onRetry={() => void list.reload()}
        emptyTitle="No active stories"
        emptyDescription="Stories shared in the last 24 hours will show up here."
        skeleton={skeleton}
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {list.items.map((story) => (
            <Card key={story._id} className="group relative aspect-[9/16] overflow-hidden border-0 p-0">
              <button type="button" className="absolute inset-0" onClick={() => setPreviewing(story)} aria-label="Preview story">
                {story.mediaType === "video" ? (
                  <video src={story.media} muted preload="metadata" className="size-full bg-black object-cover" />
                ) : (
                  <img src={story.media} alt="" loading="lazy" className="size-full object-cover" />
                )}
              </button>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/70" />
              <div className="pointer-events-none absolute inset-x-2 top-2 flex items-center gap-2 text-white">
                <UserAvatar name={story.userId?.name} src={story.userId?.profileImage} className="size-7 border border-white/60" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold">{story.userId?.name ?? "Deleted user"}</p>
                  <p className="text-[10px] text-white/75">{timeAgo(story.createdAt)}</p>
                </div>
                {story.mediaType === "video" && <Film className="ml-auto size-4 shrink-0" />}
              </div>
              <div className="absolute inset-x-2 bottom-2 flex items-center justify-between text-white">
                <span className="flex items-center gap-1 text-xs">
                  <Eye className="size-3.5" /> {story.viewerCount ?? 0} · {hoursLeft(story.expiresAt)}h left
                </span>
                <Button size="icon" variant="destructive" className="size-8" onClick={() => setDeleting(story)} aria-label="Delete story">
                  <Trash2 />
                </Button>
              </div>
            </Card>
          ))}
        </div>
        <PaginationBar page={list.page} totalPages={list.totalPages} onPageChange={list.setPage} disabled={list.loading} />
      </DataState>

      <Dialog open={previewing !== null} onOpenChange={(open) => !open && setPreviewing(null)}>
        <DialogContent className="max-w-sm p-0 sm:max-w-sm">
          {previewing && (
            <>
              <DialogHeader className="px-4 pt-4">
                <DialogTitle>{previewing.userId?.name ?? "Story"}</DialogTitle>
                <DialogDescription>
                  Posted {timeAgo(previewing.createdAt)} ago · {previewing.viewerCount ?? 0} views
                </DialogDescription>
              </DialogHeader>
              <div className="aspect-[9/16] max-h-[65vh] w-full bg-black">
                {previewing.mediaType === "video" ? (
                  <video src={previewing.media} controls autoPlay className="size-full object-contain" />
                ) : (
                  <img src={previewing.media} alt="" className="size-full object-contain" />
                )}
              </div>
              {previewing.caption && <p className="px-4 text-sm">{previewing.caption}</p>}
              <div className="px-4 pb-4">
                <Button variant="destructive" className="w-full" onClick={() => setDeleting(previewing)}>
                  <Trash2 /> Remove story
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Remove this story?"
        description="It will disappear for everyone immediately. This can't be undone."
        confirmLabel="Remove story"
        destructive
        loading={busy}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
};

export default StoryManagement;
