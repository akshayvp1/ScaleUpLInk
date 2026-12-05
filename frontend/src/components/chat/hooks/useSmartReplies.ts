import { useEffect, useRef, useState } from "react";
import aiService from "../../../services/ai/aiService";
import { useAiFeature } from "../../../hooks/useAiFeature";

interface SmartReplyMessage {
  _id: string;
  senderId: string;
  text: string;
  type?: string;
  status?: "sending" | "sent" | "error";
}

/**
 * AI quick replies for the latest incoming text message (when the admin has the feature on).
 * Returns the suggestions and a function to clear them.
 */
export function useSmartReplies(messages: SmartReplyMessage[], currentUserId: string) {
  const smartRepliesOn = useAiFeature("smartReplies");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const lastMessage = messages[messages.length - 1];

  useEffect(() => {
    setSuggestions([]);
    if (!smartRepliesOn || !lastMessage || lastMessage.senderId === currentUserId) return;
    if ((lastMessage.type ?? "text") !== "text" || lastMessage.status === "sending") return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      const transcript = messagesRef.current
        .filter((m) => (m.type ?? "text") === "text" && m.text)
        .slice(-8)
        .map((m) => ({ fromMe: m.senderId === currentUserId, text: m.text }));
      aiService
        .smartReplies(transcript, controller.signal)
        .then((replies) => {
          if (!controller.signal.aborted) setSuggestions(replies.slice(0, 3));
        })
        .catch(() => undefined);
    }, 700);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-run only when the latest message changes
  }, [lastMessage?._id, lastMessage?.senderId, lastMessage?.type, lastMessage?.status, smartRepliesOn, currentUserId]);

  return { suggestions, clearSuggestions: () => setSuggestions([]) };
}
