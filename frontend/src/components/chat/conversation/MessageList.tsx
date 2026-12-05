import { Fragment, type ReactNode, type RefObject } from "react";
import { Send } from "lucide-react";
import { DateDivider, LoadEarlierButton, MessageListSkeleton, startsNewDay } from "../chatUi";

interface ListMessage {
  _id: string;
  createdAt: string;
  status?: "sending" | "sent" | "error";
}

interface MessageListProps<T extends ListMessage> {
  messages: T[];
  scrollRef: RefObject<HTMLDivElement | null>;
  endRef: RefObject<HTMLDivElement | null>;
  hasMore: boolean;
  loadingEarlier: boolean;
  loadingHistory: boolean;
  onLoadEarlier: () => void;
  onRetry: (message: T) => void;
  renderMessage: (message: T) => ReactNode;
  /** Shown when the conversation has no messages yet. */
  empty: ReactNode;
}

/** Scrollable message list with "load earlier", day dividers and "tap to retry" for failed sends. */
export function MessageList<T extends ListMessage>(props: MessageListProps<T>) {
  const { messages, scrollRef, endRef, hasMore, loadingEarlier, loadingHistory, onLoadEarlier, onRetry, renderMessage, empty } = props;

  return (
    <div ref={scrollRef} className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain px-3 py-4 sm:px-4">
      {hasMore && messages.length > 0 && <LoadEarlierButton loading={loadingEarlier} onClick={onLoadEarlier} />}
      {loadingHistory && messages.length === 0 ? (
        <MessageListSkeleton />
      ) : messages.length > 0 ? (
        messages.map((message, index) => (
          <Fragment key={message._id}>
            {startsNewDay(messages[index - 1]?.createdAt, message.createdAt) && <DateDivider iso={message.createdAt} />}
            {renderMessage(message)}
            {message.status === "error" && (
              <button
                type="button"
                onClick={() => onRetry(message)}
                className="-mt-1 self-end text-[11px] font-medium text-destructive hover:underline"
              >
                Not sent · Tap to retry
              </button>
            )}
          </Fragment>
        ))
      ) : (
        empty
      )}
      <div ref={endRef} />
    </div>
  );
}

/** Empty-conversation placeholder. */
export function ConversationEmpty({ hint, className = "" }: { hint: string; className?: string }) {
  return (
    <div className={`flex flex-1 flex-col items-center justify-center gap-2 text-center ${className}`}>
      <div className="w-12 h-12 rounded-full flex items-center justify-center bg-primary/10">
        <Send className="h-5 w-5" style={{ color: "var(--primary)" }} />
      </div>
      <p className="text-sm font-semibold text-foreground">No messages yet</p>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}
