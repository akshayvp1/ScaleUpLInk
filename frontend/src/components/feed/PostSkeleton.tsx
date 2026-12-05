import { Card } from "../ui/card";
import { Skeleton } from "../ui/skeleton";

export function PostSkeleton() {
  return (
    <Card className="gap-3 rounded-2xl border-border/70 p-4 shadow-soft">
      <div className="flex items-center gap-3">
        <Skeleton className="size-11 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3.5 w-1/3" />
          <Skeleton className="h-3 w-1/4" />
        </div>
      </div>
      <Skeleton className="h-3.5 w-full" />
      <Skeleton className="h-3.5 w-4/5" />
      <Skeleton className="h-56 w-full rounded-xl" />
    </Card>
  );
}

export default PostSkeleton;
