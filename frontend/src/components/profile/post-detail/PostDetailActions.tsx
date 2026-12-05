import { useState, type FormEvent } from "react";
import { Bookmark, Heart, MessageCircle, Share2 } from "lucide-react";

import type { Post } from "../../../types/post/post.types";

export interface PostDetailHandlers {
  onLike: () => void;
  /** Optional extras, shown only when provided (own profile). */
  onShare?: () => void;
  onToggleSave?: () => void;
  isSaved?: boolean;
  /** Resolves true when the comment was posted (clears the input). */
  onAddComment?: (text: string) => Promise<boolean>;
}

/** Like / comment / share / save row, counters, and the comment box. */
export function PostDetailActions({
  post,
  onLike,
  onShare,
  onToggleSave,
  isSaved,
  onAddComment,
}: PostDetailHandlers & { post: Post | null }) {
  const [text, setText] = useState("");
  const canPost = Boolean(text.trim());

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canPost || !onAddComment) return;
    if (await onAddComment(text)) setText("");
  };

  return (
    <div className="p-4 border-t border-border">
      <div className="flex justify-between mb-3">
        <div className="flex space-x-4">
          <button type="button" aria-label="Like" onClick={onLike} className="text-foreground hover:text-destructive">
            <Heart className={`w-6 h-6 ${post?.isLiked ? "fill-current text-destructive" : ""}`} />
          </button>
          {onAddComment && (
            <button type="button" aria-label="Comment" className="text-foreground hover:text-primary">
              <MessageCircle className="w-6 h-6" />
            </button>
          )}
          {onShare && (
            <button type="button" aria-label="Share" onClick={onShare} className="text-foreground hover:text-primary">
              <Share2 className="w-6 h-6" />
            </button>
          )}
        </div>
        {onToggleSave && (
          <button type="button" aria-label="Save" onClick={onToggleSave} className="text-foreground hover:text-primary">
            <Bookmark className={`w-6 h-6 ${isSaved ? "fill-current" : ""}`} />
          </button>
        )}
      </div>
      <p className="font-semibold text-sm text-foreground mb-2">{post?.totalLikes || 0} likes</p>
      <p className="font-semibold text-sm text-foreground mb-2">{post?.totalComments || 0} comments</p>
      {onShare && !!post?.totalShare && (
        <p className="font-semibold text-sm text-foreground mb-2">{post.totalShare} shares</p>
      )}
      {onAddComment && (
        <form onSubmit={handleSubmit} className="flex mt-2">
          <input
            type="text"
            placeholder="Add a comment..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="flex-grow bg-transparent focus:outline-none text-sm text-foreground"
          />
          <button
            type="submit"
            disabled={!canPost}
            className={`text-primary font-semibold text-sm ${!canPost ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            Post
          </button>
        </form>
      )}
    </div>
  );
}

export default PostDetailActions;
