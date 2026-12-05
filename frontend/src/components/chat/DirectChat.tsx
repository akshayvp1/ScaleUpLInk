import { useState } from "react";
import ChatComposer from "./ChatComposer";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { prependMessages, removeMessage, resetContactUnread, setMessages } from "../../redux/features/chat/chatSlice";
import type { UserList } from "../../types/chat/types";
import chatService from "../../services/chat/chatService";
import { socket } from "../../socket/socket";
import { useCall } from "../../context/call/callContext";
import { ChatAvatar } from "./conversation/ChatAvatar";
import ProfileLink from "../common/ProfileLink";
import { ConversationHeader } from "./conversation/ConversationHeader";
import { MessageBubble } from "./conversation/MessageBubble";
import { ConversationEmpty, MessageList } from "./conversation/MessageList";
import { useComposerSend } from "./hooks/useComposerSend";
import { useConversationHistory } from "./hooks/useConversationHistory";
import { useOutbox } from "./hooks/useOutbox";
import { useSmartReplies } from "./hooks/useSmartReplies";
import { useTypingSignal } from "./hooks/useTypingSignal";
import { directOutbox, sendDirectMessage, type DirectPayload } from "./outbox/directOutbox";

interface DirectChatProps {
  contact: UserList;
  currentUserId: string;
  online: boolean;
  isTyping: boolean;
  onBack: () => void;
  onOpenInfo: () => void;
}

/** A 1:1 conversation: header, history with paging and retry, AI quick replies and the composer. */
export default function DirectChat({ contact, currentUserId, online, isTyping, onBack, onOpenInfo }: DirectChatProps) {
  const dispatch = useAppDispatch();
  const { startCall } = useCall();
  const messages = useAppSelector((s) => s.chat.messages);
  const [newMessage, setNewMessage] = useState("");
  const { suggestions, clearSuggestions } = useSmartReplies(messages, currentUserId);

  const history = useConversationHistory({
    conversationKey: contact._id,
    messages,
    fetchPage: (before, signal) => chatService.getMessages(contact._id, before, signal),
    setAll: (list) => dispatch(setMessages(list)),
    prepend: (list) => dispatch(prependMessages(list)),
    onLoaded: (loaded) => {
      const unreadIds = loaded.filter((m) => m.senderId === contact._id && !m.seen).map((m) => m._id);
      if (unreadIds.length > 0) socket.emit("mark_seen", { messageIds: unreadIds, senderId: contact._id });
      dispatch(resetContactUnread(contact._id));
    },
  });

  const outbox = useOutbox<DirectPayload>({
    outbox: directOutbox,
    scope: contact._id,
    removeAction: removeMessage,
    send: (payload) => {
      if (!currentUserId) return;
      sendDirectMessage({ dispatch, senderId: currentUserId, receiverId: contact._id, payload, showOptimistic: true });
    },
  });
  const composer = useComposerSend(newMessage, setNewMessage, outbox.send);

  const signalTyping = useTypingSignal(
    () => socket.emit("typing", { to: contact._id, from: currentUserId }),
    () => socket.emit("stop_typing", { to: contact._id, from: currentUserId })
  );

  function handleInputChange(value: string) {
    setNewMessage(value);
    if (currentUserId) signalTyping();
  }

  const call = (callType: "audio" | "video") => void startCall({ callType, targetUserId: contact._id });

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ConversationHeader
        onBack={onBack}
        onOpenInfo={onOpenInfo}
        infoLabel={`View ${contact.name}'s profile`}
        avatar={<ChatAvatar initials={contact.name.substring(0, 2).toUpperCase()} src={contact.profileImage} online={online} size="md" />}
        title={contact.name}
        subtitle={isTyping ? <span className="text-primary italic">typing...</span> : online ? "Online" : "Offline"}
        onAudioCall={() => call("audio")}
        onVideoCall={() => call("video")}
        audioLabel={`Call ${contact.name}`}
        videoLabel={`Video call ${contact.name}`}
      />

      <MessageList
        messages={messages}
        scrollRef={history.scrollRef}
        endRef={history.endRef}
        hasMore={history.hasMore}
        loadingEarlier={history.loadingEarlier}
        loadingHistory={history.loadingHistory}
        onLoadEarlier={() => void history.loadEarlier()}
        onRetry={outbox.retry}
        empty={<ConversationEmpty hint="Say hi to start the conversation!" />}
        renderMessage={(message) => (
          <MessageBubble
            message={message}
            isMe={message.senderId === currentUserId}
            read={message.seen}
            avatar={
              <ProfileLink userId={contact._id} name={contact.name} className="block rounded-full">
                <ChatAvatar initials={contact.name.charAt(0).toUpperCase()} src={contact.profileImage} size="sm" />
              </ProfileLink>
            }
          />
        )}
      />

      <ChatComposer
        value={newMessage}
        onChange={handleInputChange}
        onSend={composer.sendText}
        onSendSticker={composer.sendSticker}
        onSendAttachment={composer.sendAttachment}
        onSendPost={composer.sendPost}
        suggestions={newMessage ? undefined : suggestions}
        onPickSuggestion={(text) => {
          setNewMessage(text);
          clearSuggestions();
        }}
        placeholder="Message"
      />
    </div>
  );
}
