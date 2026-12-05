import { useState } from "react";
import { MoreHorizontal, X } from "lucide-react";

import UserAvatar from "../../common/UserAvatar";
import { cn } from "../../../lib/utils";
import type { Comment, Post } from "../../../types/post/post.types";
import PostCommentList, { type PostAuthor } from "./PostCommentList";
import PostDetailActions, { type PostDetailHandlers } from "./PostDetailActions";
import PostMediaCarousel from "./PostMediaCarousel";

interface PostDetailModalProps extends PostDetailHandlers {
  /** null keeps the modal mounted but hidden (for the fade transition). */
  post: Post | null;
  author: PostAuthor;
  comments: Comment[];
  isLoadingComments: boolean;
  onClose: () => void;
  /** When given, the author gets a "Delete Post" menu. */
  onDelete?: () => void;
}

function OwnerMenu({ onDelete }: { onDelete: () => void }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="relative">
      <button type="button" aria-label="Post options" onClick={() => setIsOpen((prev) => !prev)}>
        <MoreHorizontal className="w-5 h-5 text-foreground" />
      </button>
      {isOpen && (
        <div className="absolute right-0 top-full mt-1 w-40 bg-background border border-border rounded-md shadow-lg z-10">
          <button
            type="button"
            onClick={onDelete}
            className="w-full text-left px-4 py-2 text-sm text-destructive hover:bg-muted rounded-md"
          >
            Delete Post
          </button>
        </div>
      )}
    </div>
  );
}

/** Instagram-style post view: media on the left, caption, comments and actions on the right. */
export function PostDetailModal({
  post,
  author,
  comments,
  isLoadingComments,
  onClose,
  onDelete,
  ...handlers
}: PostDetailModalProps) {
  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center transition-opacity duration-300",
        post ? "opacity-100" : "opacity-0 pointer-events-none"
      )}
    >
      <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm" onClick={onClose} />
      <div className="relative mx-4 flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-2xl md:flex-row">
        <PostMediaCarousel key={post?._id ?? "none"} media={post?.media} mediaType={post?.mediaType} />
        <div className="flex min-h-0 w-full flex-1 flex-col md:w-2/5 md:flex-none">
          <div className="flex items-center p-4 border-b border-border">
            <UserAvatar name={author.name} src={author.profileImage} className="mr-3 size-8 ring-1 ring-border" />
            <p className="font-semibold text-sm text-foreground flex-grow">{author.name ?? "User"}</p>
            {/* Keyed by post so the menu closes when another post opens. */}
            {onDelete && <OwnerMenu key={post?._id} onDelete={onDelete} />}
          </div>
          <PostCommentList
            post={post}
            author={author}
            comments={comments}
            isLoading={isLoadingComments}
            onOpenProfile={onClose}
          />
          <PostDetailActions key={post?._id} post={post} {...handlers} />
        </div>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full bg-background/90 p-1.5 text-foreground shadow-sm backdrop-blur transition-colors hover:bg-muted"
        >
          <X className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}

export default PostDetailModal;
