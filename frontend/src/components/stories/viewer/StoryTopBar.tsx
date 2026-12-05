import type { ReactNode } from "react";
import { Pause, Play, Volume2, VolumeX, X } from "lucide-react";

import { UserAvatar } from "../../common/UserAvatar";
import ProfileLink from "../../common/ProfileLink";
import type { StoryGroup } from "../../../types/feed.types";
import { timeAgo } from "../../../lib/format";

export function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-9 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 [&_svg]:size-5"
    >
      {children}
    </button>
  );
}

interface StoryTopBarProps {
  group: StoryGroup;
  storyIndex: number;
  progress: number;
  createdAt: string;
  isVideo: boolean;
  muted: boolean;
  onToggleMuted: () => void;
  isPaused: boolean;
  onTogglePaused: () => void;
  onClose: () => void;
}

/** Progress segments, author, and mute / pause / close controls. */
export function StoryTopBar(props: StoryTopBarProps) {
  const { group, storyIndex, progress, isVideo, muted, isPaused } = props;
  return (
    <div className="absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/70 to-transparent px-3 pb-6 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="flex gap-1">
        {group.stories.map((item, index) => (
          <div key={item._id} className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/30">
            <div
              className="h-full bg-white"
              style={{ width: `${index < storyIndex ? 100 : index === storyIndex ? Math.min(100, progress * 100) : 0}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2">
        <ProfileLink
          userId={group.user._id}
          name={group.user.name}
          onNavigate={props.onClose}
          className="flex min-w-0 flex-1 items-center gap-2 hover:no-underline [&:hover_.story-author]:underline"
        >
          <UserAvatar name={group.user.name} src={group.user.profileImage} className="size-8 ring-1 ring-white/40" />
          <span className="min-w-0">
            <span className="story-author block truncate text-sm font-semibold text-white">
              {group.isOwn ? "Your story" : group.user.name}
            </span>
            <span className="block text-[11px] text-white/70">{timeAgo(props.createdAt)}</span>
          </span>
        </ProfileLink>
        {isVideo && (
          <IconButton label={muted ? "Unmute" : "Mute"} onClick={props.onToggleMuted}>
            {muted ? <VolumeX /> : <Volume2 />}
          </IconButton>
        )}
        <IconButton label={isPaused ? "Play" : "Pause"} onClick={props.onTogglePaused}>
          {isPaused ? <Play /> : <Pause />}
        </IconButton>
        <IconButton label="Close" onClick={props.onClose}>
          <X />
        </IconButton>
      </div>
    </div>
  );
}
