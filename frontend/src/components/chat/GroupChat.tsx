// Group chat area: same building blocks as the 1:1 chat, but with group socket events,
// groupMessages from Redux, and the sender's name on each message.
import { useState } from "react";
import { Users } from "lucide-react";
import ChatComposer from "./ChatComposer";
import { useAppSelector, useAppDispatch } from "../../redux/hooks";
import { setGroupMessages, prependGroupMessages, removeGroupMessage } from "../../redux/features/chat/groupSlice";
import type { Group } from "../../types/chat/types";
import groupService from "../../services/chat/groupService";
import { socket } from "../../socket/socket";
import { useCall } from "../../context/call/callContext";
import { ChatAvatar } from "./conversation/ChatAvatar";
import ProfileLink from "../common/ProfileLink";
import { ConversationHeader } from "./conversation/ConversationHeader";
import { MessageBubble } from "./conversation/MessageBubble";
import { ConversationEmpty, MessageList } from "./conversation/MessageList";
import { useComposerSend } from "./hooks/useComposerSend";
import { useConversationHistory } from "./hooks/useConversationHistory";
import { useGroupChatSocket } from "./hooks/useGroupChatSocket";
import { useOutbox } from "./hooks/useOutbox";
import { useTypingSignal } from "./hooks/useTypingSignal";
import { getSenderColor } from "./conversation/senderColor";
import { groupOutbox, sendGroupMessage, type GroupPayload } from "./outbox/groupOutbox";

interface GroupChatProps {
  selectedGroup: Group;
  onBack: () => void;
}

export default function GroupChat({ selectedGroup, onBack }: GroupChatProps) {
  const dispatch = useAppDispatch();
  const { startCall } = useCall();
  const currentUserId = useAppSelector((s) => s.auth.user?._id ?? s.auth.user?.id ?? "");
  const currentUserName = useAppSelector((s) => s.auth.user?.name ?? "");
  const groupMessages = useAppSelector((s) => s.group.groupMessages);
  const groupId = selectedGroup._id;
  const [newMessage, setNewMessage] = useState("");

  const typingText = useGroupChatSocket(groupId, currentUserId);
  const history = useConversationHistory({
    conversationKey: `${groupId}:${currentUserId}`,
    messages: groupMessages,
    fetchPage: (before, signal) => groupService.getGroupMessages(groupId, before, signal),
    setAll: (list) => dispatch(setGroupMessages(list)),
    prepend: (list) => dispatch(prependGroupMessages(list)),
    onLoaded: (loaded) => {
      const unreadIds = loaded
        .filter((m) => m.senderId !== currentUserId && !(m.seenBy ?? []).includes(currentUserId))
        .map((m) => m._id);
      if (unreadIds.length > 0) socket.emit("mark_group_seen", { messageIds: unreadIds, groupId });
    },
  });

  const outbox = useOutbox<GroupPayload>({
    outbox: groupOutbox,
    scope: groupId,
    removeAction: removeGroupMessage,
    send: (payload) => {
      if (!currentUserId) return;
      sendGroupMessage({ dispatch, groupId, senderId: currentUserId, senderName: currentUserName, payload });
    },
  });
  const composer = useComposerSend(newMessage, setNewMessage, outbox.send);

  const signalTyping = useTypingSignal(
    () => socket.emit("group_typing", { groupId, from: currentUserId, fromName: currentUserName }),
    () => socket.emit("group_stop_typing", { groupId, from: currentUserId })
  );

  function handleInputChange(value: string) {
    setNewMessage(value);
    if (currentUserId) signalTyping();
  }

  const memberCount = selectedGroup.members.length;
  const call = (callType: "audio" | "video") =>
    void startCall({ callType, groupId, groupName: selectedGroup.name });

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-muted/20">
      <ConversationHeader
        onBack={onBack}
        avatar={
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white shrink-0"
            style={{ backgroundColor: "var(--primary)" }}
          >
            <Users className="h-5 w-5" />
          </div>
        }
        title={selectedGroup.name}
        subtitle={
          typingText ? (
            <span className="text-primary italic">{typingText}</span>
          ) : (
            `${memberCount} member${memberCount !== 1 ? "s" : ""}`
          )
        }
        onAudioCall={() => call("audio")}
        onVideoCall={() => call("video")}
        audioLabel={`Audio call ${selectedGroup.name}`}
        videoLabel={`Video call ${selectedGroup.name}`}
      />

      <MessageList
        messages={groupMessages}
        scrollRef={history.scrollRef}
        endRef={history.endRef}
        hasMore={history.hasMore}
        loadingEarlier={history.loadingEarlier}
        loadingHistory={history.loadingHistory}
        onLoadEarlier={() => void history.loadEarlier()}
        onRetry={outbox.retry}
        empty={<ConversationEmpty hint="Say hi to the group!" className="mt-20" />}
        renderMessage={(message) => {
          const isMe = message.senderId === currentUserId;
          const senderColor = getSenderColor(message.senderId);
          return (
            <MessageBubble
              message={message}
              isMe={isMe}
              variant="group"
              read={(message.seenBy ?? []).length > 1}
              avatar={
                <ProfileLink userId={message.senderId} name={message.senderName} className="block rounded-full">
                  <ChatAvatar initials={message.senderName?.charAt(0).toUpperCase() ?? "?"} size="sm" color={senderColor} />
                </ProfileLink>
              }
              senderLabel={
                <ProfileLink
                  userId={message.senderId}
                  name={message.senderName}
                  className="mb-1 block w-fit text-[11px] font-semibold"
                >
                  <span style={{ color: senderColor }}>{message.senderName}</span>
                </ProfileLink>
              }
            />
          );
        }}
      />

      <ChatComposer
        value={newMessage}
        onChange={handleInputChange}
        onSend={composer.sendText}
        onSendSticker={composer.sendSticker}
        onSendAttachment={composer.sendAttachment}
        onSendPost={composer.sendPost}
        placeholder="Message group..."
      />
    </div>
  );
}
