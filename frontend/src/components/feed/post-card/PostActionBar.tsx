import type { ReactNode } from "react";
import { Bookmark, Heart, MessageCircle, Send } from "lucide-react";

import type { FeedPost } from "../../../types/feed.types";
import { formatCount } from "../../../lib/format";
import { cn } from "../../../lib/utils";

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

interface PostActionBarProps {
  post: FeedPost;
  showComments: boolean;
  onShowComments: (show: boolean | ((value: boolean) => boolean)) => void;
  onLike: () => void;
  onShare: () => void;
  onSave: () => void;
}

/** Like / comment / share counts and the four action buttons. */
export function PostActionBar({ post, showComments, onShowComments, onLike, onShare, onSave }: PostActionBarProps) {
  return (
    <>
      {(post.totalLikes > 0 || post.totalComments > 0 || post.totalShare > 0) && (
        <div className="flex items-center justify-between px-4 pt-3 text-xs text-muted-foreground">
          <span>{post.totalLikes > 0 && `${formatCount(post.totalLikes)} ${post.totalLikes === 1 ? "like" : "likes"}`}</span>
          <span className="flex gap-3">
            {post.totalComments > 0 && (
              <button type="button" className="hover:text-primary hover:underline" onClick={() => onShowComments(true)}>
                {formatCount(post.totalComments)} {post.totalComments === 1 ? "comment" : "comments"}
              </button>
            )}
            {post.totalShare > 0 && <span>{formatCount(post.totalShare)} shares</span>}
          </span>
        </div>
      )}

      <div className="mt-2 grid grid-cols-4 border-t border-border/60 px-1 py-1">
        <ActionButton
          active={post.isLiked}
          activeClass="text-rose-500"
          icon={<Heart className={cn(post.isLiked && "fill-current")} />}
          label="Like"
          onClick={onLike}
        />
        <ActionButton
          active={showComments}
          icon={<MessageCircle />}
          label="Comment"
          onClick={() => onShowComments((value) => !value)}
        />
        <ActionButton icon={<Send />} label="Share" onClick={onShare} />
        <ActionButton
          active={post.isSaved}
          icon={<Bookmark className={cn(post.isSaved && "fill-current")} />}
          label="Save"
          onClick={onSave}
        />
      </div>
    </>
  );
}
