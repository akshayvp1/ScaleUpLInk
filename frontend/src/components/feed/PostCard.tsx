import { memo, useState } from "react";

import { Card } from "../ui/card";
import { ConfirmDialog } from "../common/ConfirmDialog";
import { PostMedia } from "./PostMedia";
import { CommentsSection } from "./CommentsSection";
import { PostCardHeader } from "./post-card/PostCardHeader";
import { PostActionBar } from "./post-card/PostActionBar";
import { usePostActions } from "./post-card/usePostActions";
import type { FeedConnectionStatus, FeedPost } from "../../types/feed.types";

const PREVIEW_LENGTH = 280;

export interface PostCardProps {
  post: FeedPost;
  onUpdate: (postId: string, patch: Partial<FeedPost>) => void;
  onConnectionChange: (authorId: string, status: FeedConnectionStatus) => void;
  onDelete: (postId: string) => void;
  onShare: (postId: string) => void;
}

function PostCardComponent({ post, onUpdate, onConnectionChange, onDelete, onShare }: PostCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const actions = usePostActions(post, onUpdate, onDelete);

  const isOwn = post.connectionStatus.status === "self";
  const longText = post.content.length > PREVIEW_LENGTH;
  const text = longText && !expanded ? `${post.content.slice(0, PREVIEW_LENGTH).trimEnd()}…` : post.content;

  return (
    <Card className="gap-0 overflow-hidden rounded-2xl border-border/70 py-0 shadow-soft">
      <PostCardHeader
        post={post}
        isOwn={isOwn}
        onConnectionChange={onConnectionChange}
        onCopyLink={actions.copyLink}
        onToggleSave={actions.toggleSave}
        onRequestDelete={() => actions.setConfirmDelete(true)}
      />

      {/* Body */}
      {post.content && (
        <div className="px-4 pt-3 text-sm leading-relaxed text-foreground">
          <p className="whitespace-pre-wrap break-words">{text}</p>
          {longText && (
            <button
              type="button"
              onClick={() => setExpanded((value) => !value)}
              className="mt-1 text-xs font-semibold text-muted-foreground hover:text-primary"
            >
              {expanded ? "Show less" : "See more"}
            </button>
          )}
        </div>
      )}

      {post.postTag.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-4 pt-2">
          {post.postTag.map((tag) => (
            <span key={tag} className="text-xs font-medium text-primary">
              #{tag}
            </span>
          ))}
        </div>
      )}

      {post.media[0] && (
        <div className="mt-3">
          <PostMedia url={post.media[0]} type={post.mediaType} alt={post.content} />
        </div>
      )}

      <PostActionBar
        post={post}
        showComments={showComments}
        onShowComments={setShowComments}
        onLike={actions.toggleLike}
        onShare={() => onShare(post._id)}
        onSave={actions.toggleSave}
      />

      {showComments && (
        <CommentsSection
          postId={post._id}
          onCommentAdded={() => onUpdate(post._id, { totalComments: post.totalComments + 1 })}
        />
      )}

      <ConfirmDialog
        open={actions.confirmDelete}
        onOpenChange={actions.setConfirmDelete}
        title="Delete this post?"
        description="The post, its likes and comments will be removed permanently."
        confirmLabel="Delete"
        destructive
        loading={actions.deleting}
        onConfirm={actions.handleDelete}
      />
    </Card>
  );
}

export const PostCard = memo(PostCardComponent);
export default PostCard;
