import { useState, type ReactNode } from "react";
import { AlertCircle, Loader2, Newspaper, RefreshCw } from "lucide-react";

import { Button } from "../ui/button";
import { EmptyState } from "../common/EmptyState";
import { PostCard } from "./PostCard";
import { PostSkeleton } from "./PostSkeleton";
import ShareModal from "../basics/ShareModal";
import { useFeed } from "../../hooks/useFeed";
import { useInfiniteScroll } from "../../hooks/useInfiniteScroll";
import type { FeedScope } from "../../types/feed.types";

interface FeedListProps {
  scope: FeedScope;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
}

/** Infinite-scrolling list of posts for a feed scope. */
export function FeedList({
  scope,
  emptyTitle = "No posts yet",
  emptyDescription = "Posts from the community will show up here.",
  emptyAction,
}: FeedListProps) {
  const feed = useFeed(scope);
  const [sharePostId, setSharePostId] = useState<string | null>(null);
  const sentinelRef = useInfiniteScroll(feed.loadMore, feed.hasMore && !feed.isLoading);

  if (feed.isLoading) {
    return (
      <div className="space-y-4">
        <PostSkeleton />
        <PostSkeleton />
      </div>
    );
  }

  if (feed.error && feed.posts.length === 0) {
    return (
      <EmptyState
        icon={<AlertCircle className="size-6 text-destructive" />}
        title="Couldn't load posts"
        description={feed.error}
        action={
          <Button variant="outline" onClick={() => void feed.reload()}>
            <RefreshCw /> Try again
          </Button>
        }
      />
    );
  }

  if (feed.posts.length === 0) {
    return <EmptyState icon={<Newspaper className="size-6" />} title={emptyTitle} description={emptyDescription} action={emptyAction} />;
  }

  return (
    <div className="space-y-4">
      {feed.posts.map((post) => (
        <PostCard
          key={post._id}
          post={post}
          onUpdate={feed.updatePost}
          onConnectionChange={feed.updateAuthorConnection}
          onDelete={feed.removePost}
          onShare={setSharePostId}
        />
      ))}

      <div ref={sentinelRef} className="flex justify-center py-4">
        {feed.isLoadingMore && <Loader2 className="size-5 animate-spin text-muted-foreground" />}
        {!feed.hasMore && feed.posts.length > 3 && <p className="text-xs text-muted-foreground">You're all caught up</p>}
      </div>

      <ShareModal isOpen={Boolean(sharePostId)} postId={sharePostId} onClose={() => setSharePostId(null)} />
    </div>
  );
}

export default FeedList;
