import { Heart, Trash2 } from "lucide-react";

import MediaThumb from "../common/MediaThumb";
import type { Post } from "../../types/post/post.types";

interface ProfilePostsGridProps {
  posts: Post[];
  isLoading: boolean;
  error: string | null;
  onSelect: (post: Post) => void;
  /** When given, posts it returns true for get a delete button. */
  canDelete?: (post: Post) => boolean;
  onDelete?: (postId: string) => void;
}

/** Loading / error / empty states, then a grid of post cards. */
export function ProfilePostsGrid({ posts, isLoading, error, onSelect, canDelete, onDelete }: ProfilePostsGridProps) {
  if (isLoading) return <div className="text-center py-10 text-muted-foreground">Loading posts...</div>;
  if (error) return <div className="text-center py-10 text-destructive">Error: {error}</div>;
  if (!posts.length) {
    return (
      <div className="rounded-2xl border border-dashed border-border py-16 text-center text-muted-foreground">
        No posts yet.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
      {posts.map((post) => (
        <div
          key={post._id}
          className="group relative cursor-pointer overflow-hidden rounded-xl border border-border/70 bg-card shadow-soft transition-all hover:shadow-float"
          onClick={() => onSelect(post)}
        >
          {post.media?.length ? (
            <MediaThumb
              url={post.media[0]}
              type={post.mediaType}
              alt={post.content || "Post"}
              className="h-64 w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-64 w-full items-center justify-center bg-muted p-4">
              <p className="line-clamp-4 text-center text-sm text-muted-foreground">{post.content || "No Image"}</p>
            </div>
          )}
          {post.isLiked && (
            <Heart className="absolute top-2 right-2 w-5 h-5 fill-current text-destructive drop-shadow" />
          )}
          {onDelete && canDelete?.(post) && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (post._id) onDelete(post._id);
              }}
              className="absolute top-2 left-2 rounded-full bg-black/50 p-1.5 text-white opacity-100 transition-opacity hover:bg-destructive/90 md:opacity-0 md:group-hover:opacity-100"
              aria-label="Delete post"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

export default ProfilePostsGrid;
