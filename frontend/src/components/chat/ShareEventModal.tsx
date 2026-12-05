import { useState } from "react";
import { Loader2, Search, Send, X } from "lucide-react";
import toast from "react-hot-toast";

import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { ConnectionPicker } from "./share/ConnectionPicker";
import { EventSharePreview } from "./share/EventSharePreview";
import { shareEventToChat, type ShareEventSummary } from "./share/shareEventToChat";
import { useConnections } from "./share/useConnections";

export type { ShareEventSummary } from "./share/shareEventToChat";

interface ShareEventModalProps {
  event: ShareEventSummary;
  onClose: () => void;
}

export default function ShareEventModal({ event, onClose }: ShareEventModalProps) {
  const dispatch = useAppDispatch();
  const currentUserId = useAppSelector((state) => state.auth.user?._id ?? state.auth.user?.id ?? null);
  const openContactId = useAppSelector((state) => state.chat.selectedContact?._id ?? null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [isSending, setIsSending] = useState(false);
  const { filteredUsers, isLoading, error } = useConnections(currentUserId, query);

  const toggleUser = (userId: string) => {
    setSelectedIds((prev) => (prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]));
  };

  const handleSend = async () => {
    if (selectedIds.length === 0 || isSending) return;

    setIsSending(true);
    try {
      const sharedCount = await shareEventToChat({
        dispatch,
        event,
        receiverIds: selectedIds,
        senderId: currentUserId,
        openContactId,
      });
      toast.success(sharedCount === 1 ? "Event shared in 1 conversation." : `Event shared in ${sharedCount} conversations.`);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to share event");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-float"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
              <Send className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-sm font-bold text-foreground">Share this event</p>
              <p className="text-xs text-muted-foreground">Send a bookable event card in chat</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <EventSharePreview event={event} />

        <div className="shrink-0 px-4 pt-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search connections..." className="pl-9" />
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          <ConnectionPicker
            users={filteredUsers}
            isLoading={isLoading}
            error={error}
            selectedIds={selectedIds}
            onToggle={toggleUser}
            emptyHint="Connect with people to share events with them."
          />
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border bg-muted/20 px-5 py-3">
          <span className="text-xs text-muted-foreground">{selectedIds.length} selected</span>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleSend} disabled={selectedIds.length === 0 || isSending}>
              {isSending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Send className="mr-1.5 h-4 w-4" />}
              Send
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
