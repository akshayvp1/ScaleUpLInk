import { useState } from "react";
import { Eye, EyeOff, Heart, MessageCircle, Share2, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { PageHeader } from "../../components/common/PageHeader";
import { UserAvatar } from "../../components/common/UserAvatar";
import { ConfirmDialog } from "../../components/common/ConfirmDialog";
import { DataState, ListToolbar, PaginationBar, StatusBadge } from "../../components/admin/shared/AdminUI";
import adminService, { type AdminPost } from "../../services/admin/adminService";
import { useAdminList } from "../../hooks/useAdminList";
import { getErrorMessage } from "../../lib/apiError";
import { formatCount, timeAgo } from "../../lib/format";

const STATUS_OPTIONS = [
  { value: "all", label: "All posts" },
  { value: "active", label: "Visible" },
  { value: "hidden", label: "Hidden" },
];

function PostMediaPreview({ post }: { post: AdminPost }) {
  const url = post.media?.[0];
  if (!url) return null;
  const isVideo = post.mediaType === "video" || /\.(mp4|webm|mov)(\?|$)/i.test(url);
  return (
    <div className="overflow-hidden rounded-lg bg-muted">
      {isVideo ? (
        <video src={url} controls preload="metadata" className="max-h-72 w-full bg-black object-contain" />
      ) : (
        <img src={url} alt="" loading="lazy" className="max-h-72 w-full object-cover" />
      )}
    </div>
  );
}

const PostManagement = () => {
  const list = useAdminList(adminService.listPosts, { limit: 12 });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<AdminPost | null>(null);

  const toggleVisibility = async (post: AdminPost) => {
    const next = post.status === "hidden" ? "active" : "hidden";
    setBusyId(post._id);
    try {
      await adminService.setPostStatus(post._id, next);
      if (list.status !== "all" && list.status !== next) list.removeItem((item) => item._id === post._id);
      else list.updateItem((item) => item._id === post._id, (item) => ({ ...item, status: next }));
      toast.success(next === "hidden" ? "Post hidden from the feed" : "Post is visible again");
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't update the post."));
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusyId(deleting._id);
    try {
      await adminService.deletePost(deleting._id);
      list.removeItem((item) => item._id === deleting._id);
      toast.success("Post deleted");
      setDeleting(null);
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't delete the post."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <PageHeader title="Posts" description="Moderate the feed. Hidden posts disappear for everyone but can be restored." />

      <ListToolbar
        search={list.search}
        onSearchChange={list.setSearch}
        placeholder="Search post text"
        total={list.total}
        filters={[{ label: "Visibility", value: list.status, onChange: list.setStatus, options: STATUS_OPTIONS }]}
      />

      <DataState
        loading={list.loading}
        error={list.error}
        isEmpty={list.items.length === 0}
        onRetry={() => void list.reload()}
        emptyTitle="No posts found"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {list.items.map((post) => (
            <Card key={post._id} className="flex flex-col gap-3 p-4">
              <div className="flex items-center gap-3">
                <UserAvatar name={post.userid?.name} src={post.userid?.profileImage} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{post.userid?.name ?? "Deleted user"}</p>
                  <p className="text-xs text-muted-foreground">
                    <span className="capitalize">{post.userid?.role ?? "member"}</span> · {timeAgo(post.createdAt)}
                  </p>
                </div>
                {post.status === "hidden" ? <StatusBadge tone="neutral">Hidden</StatusBadge> : <StatusBadge tone="success">Visible</StatusBadge>}
              </div>

              {post.content && <p className="line-clamp-5 whitespace-pre-line break-words text-sm">{post.content}</p>}
              <PostMediaPreview post={post} />

              <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-3 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Heart className="size-4" /> {formatCount(post.totalLikes ?? 0)}
                </span>
                <span className="flex items-center gap-1">
                  <MessageCircle className="size-4" /> {formatCount(post.totalComments ?? 0)}
                </span>
                <span className="flex items-center gap-1">
                  <Share2 className="size-4" /> {formatCount(post.totalShare ?? 0)}
                </span>
                <div className="ml-auto flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => void toggleVisibility(post)} disabled={busyId === post._id}>
                    {post.status === "hidden" ? <Eye /> : <EyeOff />} {post.status === "hidden" ? "Unhide" : "Hide"}
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => setDeleting(post)} disabled={busyId === post._id} aria-label="Delete post">
                    <Trash2 />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
        <PaginationBar page={list.page} totalPages={list.totalPages} onPageChange={list.setPage} disabled={list.loading} />
      </DataState>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete this post permanently?"
        description="The post, its likes, comments and shares will be removed. This can't be undone — hide it instead if you might restore it."
        confirmLabel="Delete post"
        destructive
        loading={busyId === deleting?._id}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
};

export default PostManagement;
