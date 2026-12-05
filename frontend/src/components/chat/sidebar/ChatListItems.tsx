import type { ReactNode } from "react";
import { Users } from "lucide-react";
import type { Group, UserList } from "../../../types/chat/types";
import { ChatAvatar } from "../conversation/ChatAvatar";

interface ChatListRowProps {
  active: boolean;
  onClick: () => void;
  avatar: ReactNode;
  title: string;
  subtitle: string;
  unread?: number;
}

function ChatListRow({ active, onClick, avatar, title, subtitle, unread = 0 }: ChatListRowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60 ${active ? "bg-primary/10" : ""}`}
    >
      {avatar}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-foreground">{title}</p>
        <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
      </div>
      {unread > 0 && (
        <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">{unread}</span>
      )}
    </button>
  );
}

export function ContactListItem(props: { user: UserList; active: boolean; online: boolean; onSelect: (user: UserList) => void }) {
  const { user, active, online, onSelect } = props;
  const subtitle = [user.username ? `@${user.username}` : "", user.profession || (user.username ? "" : "Member")]
    .filter(Boolean)
    .join(" · ");

  return (
    <ChatListRow
      active={active}
      onClick={() => onSelect(user)}
      avatar={<ChatAvatar initials={user.name.substring(0, 2).toUpperCase()} src={user.profileImage} online={online} />}
      title={user.name}
      subtitle={subtitle}
      unread={user.unreadCount}
    />
  );
}

export function GroupListItem({ group, active, onSelect }: { group: Group; active: boolean; onSelect: (group: Group) => void }) {
  const count = group.members.length;

  return (
    <ChatListRow
      active={active}
      onClick={() => onSelect(group)}
      avatar={
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
          style={{ backgroundColor: "color-mix(in srgb, var(--primary) 12%, transparent)" }}
        >
          <Users className="h-5 w-5" style={{ color: "var(--primary)" }} />
        </div>
      }
      title={group.name}
      subtitle={`${count} member${count !== 1 ? "s" : ""}`}
      unread={group.unreadCount}
    />
  );
}
