import { useEffect, useRef, useState } from "react";
import { toast } from "react-hot-toast";

interface HistoryMessage {
  _id: string;
  tempId?: string;
  status?: "sending" | "sent" | "error";
  createdAt: string;
}

interface HistoryPage<T> {
  success: boolean;
  data?: T[];
  hasMore?: boolean;
}

interface UseConversationHistoryOptions<T extends HistoryMessage> {
  /** Identifies the open conversation; history reloads when it changes. `null` loads nothing. */
  conversationKey: string | null;
  messages: T[];
  /** One page of history, optionally older than `before` (an ISO date). */
  fetchPage: (before?: string, signal?: AbortSignal) => Promise<HistoryPage<T>>;
  setAll: (messages: T[]) => void;
  prepend: (messages: T[]) => void;
  /** Called with the first page once it has loaded (e.g. to mark messages seen). */
  onLoaded?: (messages: T[]) => void;
}

const asSent = <T extends HistoryMessage>(list: T[]): T[] => list.map((m) => ({ ...m, status: "sent" as const }));

/**
 * Loads a conversation's history (aborting stale requests when switching quickly), pages older
 * messages with `?before=` while keeping the scroll position, and scrolls to the newest message
 * on every other change.
 */
export function useConversationHistory<T extends HistoryMessage>(options: UseConversationHistoryOptions<T>) {
  const { conversationKey, messages } = options;
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const scrollRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const skipAutoScrollRef = useRef(false);
  const [hasMore, setHasMore] = useState(false);
  const [loadingEarlier, setLoadingEarlier] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    // Loading older history keeps the reader where they were.
    if (skipAutoScrollRef.current) {
      skipAutoScrollRef.current = false;
      return;
    }
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (conversationKey === null) return;
    const controller = new AbortController();
    const { fetchPage, setAll } = optionsRef.current;
    setAll([]);
    setHasMore(false);
    setLoadingHistory(true);

    void fetchPage(undefined, controller.signal).then((res) => {
      if (controller.signal.aborted) return;
      setLoadingHistory(false);
      if (!res.success || !res.data) return;
      setHasMore(Boolean(res.hasMore));
      const loaded = asSent(res.data);
      optionsRef.current.setAll(loaded);
      optionsRef.current.onLoaded?.(loaded);
    });
    return () => controller.abort();
  }, [conversationKey]);

  const loadEarlier = async () => {
    const oldest = messages.find((m) => !m.tempId || m.status === "sent");
    if (conversationKey === null || !oldest || loadingEarlier) return;
    setLoadingEarlier(true);
    const container = scrollRef.current;
    const previousHeight = container?.scrollHeight ?? 0;
    const res = await optionsRef.current.fetchPage(oldest.createdAt);
    setLoadingEarlier(false);
    if (!res.success || !res.data) {
      toast.error("Couldn't load earlier messages");
      return;
    }
    setHasMore(Boolean(res.hasMore));
    skipAutoScrollRef.current = true;
    optionsRef.current.prepend(asSent(res.data));
    requestAnimationFrame(() => {
      if (container) container.scrollTop = container.scrollHeight - previousHeight;
    });
  };

  return { scrollRef, endRef, hasMore, loadingEarlier, loadingHistory, loadEarlier };
}
