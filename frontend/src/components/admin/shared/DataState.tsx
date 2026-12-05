import type { ReactNode } from "react";
import { AlertCircle, Inbox, RefreshCw } from "lucide-react";

import { Button } from "../../ui/button";
import { Skeleton } from "../../ui/skeleton";
import { EmptyState } from "../../common/EmptyState";
import { cn } from "../../../lib/utils";

interface DataStateProps {
  loading: boolean;
  error: string | null;
  isEmpty: boolean;
  onRetry: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  skeleton?: ReactNode;
  children: ReactNode;
}

/** Renders loading, error and empty states so pages only describe the happy path. */
export function DataState({
  loading,
  error,
  isEmpty,
  onRetry,
  emptyTitle = "Nothing here yet",
  emptyDescription = "Try changing the filters or search.",
  skeleton,
  children,
}: DataStateProps) {
  if (loading && isEmpty) {
    return (
      skeleton ?? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      )
    );
  }
  if (error) {
    return (
      <EmptyState
        icon={<AlertCircle className="size-6 text-destructive" />}
        title="Something went wrong"
        description={error}
        action={
          <Button variant="outline" onClick={onRetry}>
            <RefreshCw /> Try again
          </Button>
        }
      />
    );
  }
  if (isEmpty) {
    return <EmptyState icon={<Inbox className="size-6" />} title={emptyTitle} description={emptyDescription} />;
  }
  return <div className={cn("transition-opacity", loading && "pointer-events-none opacity-60")}>{children}</div>;
}
