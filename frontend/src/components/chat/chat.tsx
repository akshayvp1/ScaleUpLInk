// Chat screen: contact/group sidebar plus the open 1:1 or group conversation.
import { useState } from "react";
import { Send } from "lucide-react";
import GroupChat from "./GroupChat";
import DirectChat from "./DirectChat";
import CreateGroupModal from "./CreateGroupModal";
import ContactInfoModal from "./ContactInfoModal";
import { ChatSidebar } from "./sidebar/ChatSidebar";
import { ChatBreadcrumbs } from "./sidebar/ChatBreadcrumbs";
import { useChatIdentity } from "./hooks/useChatIdentity";
import { useChatSelection } from "./hooks/useChatSelection";
import { useDirectChatSocket } from "./hooks/useDirectChatSocket";

function NoConversation() {
  return (
    <div className="hidden flex-1 flex-col items-center justify-center gap-3 p-8 text-center md:flex">
      <div className="w-16 h-16 rounded-full flex items-center justify-center bg-primary/10">
        <Send className="h-7 w-7" style={{ color: "var(--primary)" }} />
      </div>
      <p className="text-lg font-extrabold text-foreground">Your Messages</p>
      <p className="text-sm text-muted-foreground">Select a conversation or group to start chatting.</p>
    </div>
  );
}

export default function Chat() {
  const { currentUserId, authToken } = useChatIdentity();
  const [showCreateGroup, setShowCreateGroup] = useState(false);

  const selection = useChatSelection(() => live.setIsTyping(false));
  const { selectedContact, selectedGroup } = selection;
  const live = useDirectChatSocket({
    currentUserId,
    authToken,
    selectedContactId: selectedContact?._id ?? null,
    selectedGroupId: selectedGroup?._id ?? null,
  });

  return (
    <div className="flex h-dvh w-full min-h-0 overflow-hidden bg-background font-sans">
      <ChatSidebar
        visible={selection.showSidebar}
        contacts={selection.contacts}
        groups={selection.groups}
        selectedContactId={selectedContact?._id}
        selectedGroupId={selectedGroup?._id}
        onlineUsers={live.onlineUsers}
        onSelectContact={selection.selectContact}
        onSelectGroup={selection.selectGroup}
        onCreateGroup={() => setShowCreateGroup(true)}
        onMessages={selection.goToMessages}
      />

      <div className={`${selection.showSidebar ? "hidden md:flex" : "flex"} min-h-0 h-full min-w-0 flex-1 flex-col bg-muted/20`}>
        <div className="hidden shrink-0 items-center border-b border-border/70 bg-card px-4 py-2 md:flex">
          <ChatBreadcrumbs onMessages={selection.goToMessages} />
        </div>

        {selectedGroup && <GroupChat selectedGroup={selectedGroup} onBack={selection.goToMessages} />}

        {selectedContact && !selectedGroup && (
          <DirectChat
            contact={selectedContact}
            currentUserId={currentUserId}
            online={live.onlineUsers.has(selectedContact._id)}
            isTyping={live.isTyping}
            onBack={selection.goToMessages}
            onOpenInfo={() => selection.setShowContactInfo(true)}
          />
        )}

        {!selectedContact && !selectedGroup && <NoConversation />}
      </div>

      {showCreateGroup && (
        <CreateGroupModal onClose={() => setShowCreateGroup(false)} onGroupCreated={() => void selection.refreshGroups()} />
      )}

      {selectedContact && selection.showContactInfo && (
        <ContactInfoModal contact={selectedContact} onClose={() => selection.setShowContactInfo(false)} />
      )}
    </div>
  );
}
