import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Briefcase, Plus, Search, Users } from "lucide-react";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import type { Group, UserList } from "../../../types/chat/types";
import { ChatBreadcrumbs } from "./ChatBreadcrumbs";
import { ContactListItem, GroupListItem } from "./ChatListItems";

interface ChatSidebarProps {
  visible: boolean;
  contacts: UserList[];
  groups: Group[];
  selectedContactId?: string;
  selectedGroupId?: string;
  onlineUsers: Set<string>;
  onSelectContact: (user: UserList) => void;
  onSelectGroup: (group: Group) => void;
  onCreateGroup: () => void;
  onMessages: () => void;
}

/** Searchable list of contacts and groups, with "new group" and an empty state. */
export function ChatSidebar(props: ChatSidebarProps) {
  const { visible, contacts, groups, selectedContactId, selectedGroupId, onlineUsers } = props;
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const query = searchQuery.toLowerCase();
  const filteredContacts = contacts.filter((c) => c.name.toLowerCase().includes(query));
  const filteredGroups = groups.filter((g) => g.name.toLowerCase().includes(query));

  return (
    <div
      className={`${visible ? "flex" : "hidden md:flex"} h-full min-h-0 w-full shrink-0 flex-col border-r border-border/70 bg-card md:w-80 xl:w-[360px]`}
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-3">
        <ChatBreadcrumbs onMessages={props.onMessages} />
        <Button
          variant="ghost"
          size="icon"
          className="relative text-muted-foreground hover:text-foreground"
          onClick={props.onCreateGroup}
          aria-label="Create new group"
          title="New group"
        >
          <Users className="h-5 w-5" />
          <Plus className="absolute bottom-1.5 right-1.5 h-3 w-3 rounded-full bg-card" />
        </Button>
      </div>

      <div className="shrink-0 px-4 py-3">
        <div className="relative">
          <Input
            type="text"
            placeholder="Search chats..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="rounded-xl border-transparent bg-muted pl-9 text-sm"
          />
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {filteredContacts.map((user) => (
          <ContactListItem
            key={user._id}
            user={user}
            active={selectedContactId === user._id}
            online={onlineUsers.has(user._id)}
            onSelect={props.onSelectContact}
          />
        ))}
        {filteredGroups.map((group) => (
          <GroupListItem key={group._id} group={group} active={selectedGroupId === group._id} onSelect={props.onSelectGroup} />
        ))}

        {filteredContacts.length === 0 && filteredGroups.length === 0 && (
          <div className="mt-12 flex flex-col items-center gap-2 px-4 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <Search className="h-5 w-5" style={{ color: "var(--primary)" }} />
            </div>
            <p className="text-sm font-semibold text-foreground">No chats found</p>
            <p className="text-xs text-muted-foreground">Connect with people or create a group to start chatting.</p>
            <Button size="sm" variant="outline" className="mt-1 gap-1.5" onClick={() => navigate("/investors")}>
              <Briefcase className="h-4 w-4" /> Discover investors
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
