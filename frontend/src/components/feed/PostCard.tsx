import { memo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Bookmark, Heart, Link2, MessageCircle, MoreHorizontal, Send, Trash2 } from "lucide-react";
import { toast } from "react-hot-toast";

import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { ConfirmDialog } from "../common/ConfirmDialog";
import { UserAvatar } from "../common/UserAvatar";
import { ConnectButton } from "./ConnectButton";
import { PostMedia } from "./PostMedia";
import { CommentsSection } from "./CommentsSection";
import feedService from "../../services/feed/feedService";
import type { FeedConnectionStatus, FeedPost } from "../../types/feed.types";
import { formatCount, timeAgo } from "../../lib/format";
import { getErrorMessage } from "../../lib/apiError";
import { cn } from "../../lib/utils";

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
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [liking, setLiking] = useState(false);

  const { author } = post;
  const isOwn = post.connectionStatus.status === "self";
  const profilePath = isOwn ? "/profile" : `/profile/${author._id}`;
  const longText = post.content.length > PREVIEW_LENGTH;
  const text = longText && !expanded ? `${post.content.slice(0, PREVIEW_LENGTH).trimEnd()}…` : post.content;

  const toggleLike = async () => {
    if (liking) return;
    const wasLiked = post.isLiked;
    setLiking(true);
    onUpdate(post._id, { isLiked: !wasLiked, totalLikes: Math.max(0, post.totalLikes + (wasLiked ? -1 : 1)) });
    try {
      const result = wasLiked ? await feedService.unlike(post._id) : await feedService.like(post._id);
      onUpdate(post._id, { isLiked: result.liked, totalLikes: result.totalLikes });
    } catch (error) {
      onUpdate(post._id, { isLiked: wasLiked, totalLikes: post.totalLikes });
      toast.error(getErrorMessage(error));
    } finally {
      setLiking(false);
    }
  };

  const toggleSave = async () => {
    const wasSaved = post.isSaved;
    onUpdate(post._id, { isSaved: !wasSaved });
    try {
      const { saved } = await feedService.toggleSave(post._id);
      onUpdate(post._id, { isSaved: saved });
      toast.success(saved ? "Saved to your list" : "Removed from saved");
    } catch (error) {
      onUpdate(post._id, { isSaved: wasSaved });
      toast.error(getErrorMessage(error));
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/post/${post._id}`);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy the link");
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await feedService.deletePost(post._id);
      onDelete(post._id);
      toast.success("Post deleted");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <Card className="gap-0 overflow-hidden rounded-2xl border-border/70 py-0 shadow-soft">
      {/* Header */}
      <div className="flex items-start gap-3 px-4 pt-4">
        <Link to={profilePath} className="shrink-0">
          <UserAvatar name={author.name} src={author.profileImage} className="size-11" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Link to={profilePath} className="truncate text-sm font-semibold text-foreground hover:text-primary hover:underline">
              {author.name}
            </Link>
            {author.role === "investor" && (
              <Badge variant="secondary" className="h-5 px-1.5 text-[10px] uppercase tracking-wide">
                Investor
              </Badge>
            )}
          </div>
          {(author.username || author.profession) && (
            <p className="truncate text-xs text-muted-foreground">
              {[author.username && `@${author.username}`, author.profession].filter(Boolean).join(" · ")}
            </p>
          )}
          <p className="text-[11px] text-muted-foreground">{timeAgo(post.createdAt)}</p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {!isOwn && (
            <ConnectButton
              userId={author._id}
              status={post.connectionStatus}
              onChange={(status) => onConnectionChange(author._id, status)}
              size="xs"
              className="h-7 px-2.5"
            />
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" className="rounded-full" aria-label="Post options">
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={copyLink}>
                <Link2 /> Copy link
              </DropdownMenuItem>
              <DropdownMenuItem onClick={toggleSave}>
                <Bookmark /> {post.isSaved ? "Remove from saved" : "Save post"}
              </DropdownMenuItem>
              {isOwn && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onClick={() => setConfirmDelete(true)}>
                    <Trash2 /> Delete post
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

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

      {/* Counts */}
      {(post.totalLikes > 0 || post.totalComments > 0 || post.totalShare > 0) && (
        <div className="flex items-center justify-between px-4 pt-3 text-xs text-muted-foreground">
          <span>{post.totalLikes > 0 && `${formatCount(post.totalLikes)} ${post.totalLikes === 1 ? "like" : "likes"}`}</span>
          <span className="flex gap-3">
            {post.totalComments > 0 && (
              <button type="button" className="hover:text-primary hover:underline" onClick={() => setShowComments(true)}>
                {formatCount(post.totalComments)} {post.totalComments === 1 ? "comment" : "comments"}
              </button>
            )}
            {post.totalShare > 0 && <span>{formatCount(post.totalShare)} shares</span>}
          </span>
        </div>
      )}

      {/* Actions */}
      <div className="mt-2 grid grid-cols-4 border-t border-border/60 px-1 py-1">
        <ActionButton
          active={post.isLiked}
          activeClass="text-rose-500"
          icon={<Heart className={cn(post.isLiked && "fill-current")} />}
          label="Like"
          onClick={toggleLike}
        />
        <ActionButton
          active={showComments}
          icon={<MessageCircle />}
          label="Comment"
          onClick={() => setShowComments((value) => !value)}
        />
        <ActionButton icon={<Send />} label="Share" onClick={() => onShare(post._id)} />
        <ActionButton
          active={post.isSaved}
          icon={<Bookmark className={cn(post.isSaved && "fill-current")} />}
          label="Save"
          onClick={toggleSave}
        />
      </div>

      {showComments && (
        <CommentsSection
          postId={post._id}
          onCommentAdded={() => onUpdate(post._id, { totalComments: post.totalComments + 1 })}
        />
      )}

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete this post?"
        description="The post, its likes and comments will be removed permanently."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
      />
    </Card>
  );
}

interface ActionButtonProps {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  active?: boolean;
  activeClass?: string;
}

function ActionButton({ icon, label, onClick, active = false, activeClass = "text-primary" }: ActionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-10 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:text-sm [&_svg]:size-[18px]",
        active && activeClass
      )}
    >
      {icon}
      <span className="hidden min-[400px]:inline">{label}</span>
    </button>
  );
}

export const PostCard = memo(PostCardComponent);
export default PostCard;
