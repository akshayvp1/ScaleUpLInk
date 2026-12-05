import type { ReactNode } from "react";
import { Heart } from "lucide-react";

import type { AppNotification } from "../../services/notification/notificationService";
import type { NotificationGroup } from "./notificationBuckets";
import NotificationItem from "./NotificationItem";

interface NotificationListProps {
  groups: NotificationGroup[];
  isLoading: boolean;
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
  onOpen: (notification: AppNotification) => void;
  renderAction: (notification: AppNotification) => ReactNode;
}

function EmptyNotifications() {
  return (
    <div className="mx-4 mt-6 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border py-16">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Heart className="h-7 w-7" />
      </div>
      <p className="text-base font-semibold text-foreground">Activity On Your Posts</p>
      <p className="max-w-xs px-6 text-center text-sm text-muted-foreground">
        When someone likes, comments, follows, connects, or shares one of your posts, it'll show up
        here.
      </p>
    </div>
  );
}

/** Date-grouped notification sections with a "Load more" footer. */
export function NotificationList({
  groups,
  isLoading,
  hasMore,
  isLoadingMore,
  onLoadMore,
  onOpen,
  renderAction,
}: NotificationListProps) {
  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-muted border-t-primary" />
      </div>
    );
  }

  if (groups.length === 0) return <EmptyNotifications />;

  return (
    <>
      {groups.map(({ bucket, items }) => (
        <div
          key={bucket}
          className="mx-4 mt-4 overflow-hidden rounded-2xl border border-border bg-card shadow-soft"
        >
          <p className="border-b border-border/60 bg-muted/30 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {bucket}
          </p>
          <div className="divide-y divide-border/60">
            {items.map((notification) => (
              <NotificationItem
                key={notification._id}
                notification={notification}
                onOpen={onOpen}
                action={renderAction(notification)}
              />
            ))}
          </div>
        </div>
      ))}

      {hasMore && (
        <div className="flex justify-center py-6">
          <button
            type="button"
            onClick={onLoadMore}
            disabled={isLoadingMore}
            className="rounded-xl border border-border bg-card px-5 py-2 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-muted disabled:opacity-50"
          >
            {isLoadingMore ? "Loading..." : "Load more"}
          </button>
        </div>
      )}
    </>
  );
}

export default NotificationList;
