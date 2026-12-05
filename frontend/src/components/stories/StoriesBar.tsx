import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";

import { UserAvatar } from "../common/UserAvatar";
import { Skeleton } from "../ui/skeleton";
import { StoryViewer } from "./StoryViewer";
import { StoryComposerDialog } from "./StoryComposerDialog";
import storyService from "../../services/story/storyService";
import type { StoryGroup } from "../../types/feed.types";
import { useCurrentUser } from "../../hooks/useCurrentUser";
import { cn } from "../../lib/utils";

/** Horizontal strip of stories from you and your connections. */
export function StoriesBar({ className }: { className?: string }) {
  const user = useCurrentUser();
  const [groups, setGroups] = useState<StoryGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      setGroups(await storyService.getFeed());
    } catch {
      // Stories are non-critical: keep the bar quietly empty on failure.
      setGroups([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const ownGroup = groups.find((group) => group.isOwn);
  const others = groups.filter((group) => !group.isOwn);

  const markViewed = (storyId: string) =>
    setGroups((prev) =>
      prev.map((group) => {
        if (!group.stories.some((story) => story._id === storyId)) return group;
        const stories = group.stories.map((story) => (story._id === storyId ? { ...story, viewed: true } : story));
        return { ...group, stories, hasUnseen: stories.some((story) => !story.viewed) };
      })
    );

  const removeStory = (storyId: string) =>
    setGroups((prev) =>
      prev
        .map((group) => ({ ...group, stories: group.stories.filter((story) => story._id !== storyId) }))
        .filter((group) => group.stories.length > 0)
    );

  if (loading) {
    return (
      <div className={cn("flex gap-4 overflow-hidden rounded-2xl border border-border/70 bg-card p-4 shadow-soft", className)}>
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="flex shrink-0 flex-col items-center gap-2">
            <Skeleton className="size-16 rounded-full" />
            <Skeleton className="h-2.5 w-12" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      <div className={cn("rounded-2xl border border-border/70 bg-card shadow-soft", className)}>
        <div className="flex gap-4 overflow-x-auto px-4 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {/* Your story */}
          <div className="flex w-16 shrink-0 flex-col items-center gap-1.5">
            <div className="relative">
              <button
                type="button"
                onClick={() => (ownGroup ? setViewerIndex(groups.indexOf(ownGroup)) : setComposerOpen(true))}
                className={cn("rounded-full p-[2px]", ownGroup ? "bg-gradient-to-tr from-primary to-sky-400" : "bg-border")}
                aria-label={ownGroup ? "View your story" : "Add a story"}
              >
                <span className="block rounded-full bg-card p-[2px]">
                  <UserAvatar name={user.name} src={user.profileImage} className="size-14" />
                </span>
              </button>
              <button
                type="button"
                onClick={() => setComposerOpen(true)}
                className="absolute -bottom-0.5 -right-0.5 flex size-6 items-center justify-center rounded-full border-2 border-card bg-primary text-primary-foreground"
                aria-label="Add a story"
              >
                <Plus className="size-3.5" />
              </button>
            </div>
            <span className="w-full truncate text-center text-[11px] font-medium text-muted-foreground">Your story</span>
          </div>

          {others.map((group) => (
            <button
              key={group.user._id}
              type="button"
              onClick={() => setViewerIndex(groups.indexOf(group))}
              className="flex w-16 shrink-0 flex-col items-center gap-1.5"
            >
              <span
                className={cn(
                  "rounded-full p-[2px]",
                  group.hasUnseen ? "bg-gradient-to-tr from-primary via-sky-400 to-emerald-400" : "bg-border"
                )}
              >
                <span className="block rounded-full bg-card p-[2px]">
                  <UserAvatar name={group.user.name} src={group.user.profileImage} className="size-14" />
                </span>
              </span>
              <span
                className={cn(
                  "w-full truncate text-center text-[11px]",
                  group.hasUnseen ? "font-semibold text-foreground" : "text-muted-foreground"
                )}
              >
                {group.user.name.split(" ")[0]}
              </span>
            </button>
          ))}

          {others.length === 0 && (
            <p className="self-center whitespace-nowrap pr-4 text-xs text-muted-foreground">
              Stories from your connections will appear here.
            </p>
          )}
        </div>
      </div>

      {viewerIndex !== null && groups[viewerIndex] && (
        <StoryViewer
          groups={groups}
          startGroupIndex={viewerIndex}
          onClose={() => setViewerIndex(null)}
          onViewed={markViewed}
          onDeleted={removeStory}
        />
      )}

      <StoryComposerDialog open={composerOpen} onOpenChange={setComposerOpen} onCreated={() => void load()} />
    </>
  );
}

export default StoriesBar;
