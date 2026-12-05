import { Bookmark, Link2, MoreHorizontal, Trash2 } from "lucide-react";

import { Button } from "../../ui/button";
import { Badge } from "../../ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../ui/dropdown-menu";
import { UserAvatar } from "../../common/UserAvatar";
import ProfileLink from "../../common/ProfileLink";
import { ConnectButton } from "../ConnectButton";
import type { FeedConnectionStatus, FeedPost } from "../../../types/feed.types";
import { timeAgo } from "../../../lib/format";

interface PostCardHeaderProps {
  post: FeedPost;
  isOwn: boolean;
  onConnectionChange: (authorId: string, status: FeedConnectionStatus) => void;
  onCopyLink: () => void;
  onToggleSave: () => void;
  onRequestDelete: () => void;
}

/** Author, timestamp, connect button and the post options menu. */
export function PostCardHeader({ post, isOwn, onConnectionChange, onCopyLink, onToggleSave, onRequestDelete }: PostCardHeaderProps) {
  const { author } = post;

  return (
    <div className="flex items-start gap-3 px-4 pt-4">
      <ProfileLink userId={author._id} name={author.name} className="shrink-0 rounded-full">
        <UserAvatar name={author.name} src={author.profileImage} className="size-11" />
      </ProfileLink>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <ProfileLink userId={author._id} name={author.name} className="truncate text-sm font-semibold text-foreground hover:text-primary">
            {author.name}
          </ProfileLink>
          {author.role === "investor" && (
            <Badge variant="secondary" className="h-5 px-1.5 text-[10px] uppercase tracking-wide">
              Investor
            </Badge>
          )}
        </div>
        {(author.username || author.profession) && (
          <p className="truncate text-xs text-muted-foreground">
            {[author.username && `@${author.username}`, author.profession].filter(Boolean).join(" · ")}
          </p>
        )}
        <p className="text-[11px] text-muted-foreground">{timeAgo(post.createdAt)}</p>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {!isOwn && (
          <ConnectButton
            userId={author._id}
            status={post.connectionStatus}
            onChange={(status) => onConnectionChange(author._id, status)}
            size="xs"
            className="h-7 px-2.5"
          />
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="rounded-full" aria-label="Post options">
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onCopyLink}>
              <Link2 /> Copy link
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onToggleSave}>
              <Bookmark /> {post.isSaved ? "Remove from saved" : "Save post"}
            </DropdownMenuItem>
            {isOwn && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onClick={onRequestDelete}>
                  <Trash2 /> Delete post
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
