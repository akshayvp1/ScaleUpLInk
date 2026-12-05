import { useEffect, useMemo, useState } from "react";
import { Check, Loader2, Search, Users } from "lucide-react";
import { toast } from "react-hot-toast";

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { UserAvatar } from "../common/UserAvatar";
import { EmptyState } from "../common/EmptyState";
import postService, { ConnectionUser } from "../../services/post/postService";
import { useCurrentUser } from "../../hooks/useCurrentUser";
import { getErrorMessage } from "../../lib/apiError";
import { cn } from "../../lib/utils";

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  postId: string | null;
  /** @deprecated Recipients now come from your connections. Kept for older callers. */
  followerIds?: string[];
  /** @deprecated Recipients now come from your connections. Kept for older callers. */
  followingIds?: string[];
}

/** Sends a post to selected connections (as a chat message + notification). */
const ShareModal = ({ isOpen, onClose, postId }: ShareModalProps) => {
  const currentUser = useCurrentUser();
  const [people, setPeople] = useState<ConnectionUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setSelected(new Set());
    setSearch("");
    setLoading(true);

    postService
      .getConnections()
      .then((connections) => {
        const others = connections
          .map((connection) =>
            connection.requester?._id === currentUser.id ? connection.recipient : connection.requester
          )
          .filter((person): person is ConnectionUser => Boolean(person?._id));
        setPeople(others);
      })
      .catch((error) => toast.error(getErrorMessage(error, "Couldn't load your connections")))
      .finally(() => setLoading(false));
  }, [isOpen, currentUser.id]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return term ? people.filter((person) => person.name?.toLowerCase().includes(term)) : people;
  }, [people, search]);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const send = async () => {
    if (!postId || selected.size === 0) return;
    setSending(true);
    try {
      await postService.shareToUsers(postId, [...selected]);
      toast.success(selected.size === 1 ? "Post sent" : `Post sent to ${selected.size} people`);
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't share the post"));
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[85dvh] flex-col sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Send to connections</DialogTitle>
          <DialogDescription>They'll get it in their messages and notifications.</DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search connections" className="pl-9" />
        </div>

        <div className="-mx-2 min-h-40 flex-1 overflow-y-auto px-2">
          {loading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<Users className="size-6" />}
              title={people.length ? "No matches" : "No connections yet"}
              description={people.length ? "Try another name." : "Connect with people to share posts with them."}
              className="py-8"
            />
          ) : (
            <ul className="space-y-1">
              {filtered.map((person) => {
                const isSelected = selected.has(person._id);
                return (
                  <li key={person._id}>
                    <button
                      type="button"
                      onClick={() => toggle(person._id)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-accent",
                        isSelected && "bg-primary/10"
                      )}
                    >
                      <UserAvatar name={person.name} src={person.profileImage} className="size-9" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{person.name}</span>
                        {person.profession && <span className="block truncate text-xs text-muted-foreground">{person.profession}</span>}
                      </span>
                      <span
                        className={cn(
                          "flex size-5 items-center justify-center rounded-full border",
                          isSelected ? "border-primary bg-primary text-primary-foreground" : "border-border"
                        )}
                      >
                        {isSelected && <Check className="size-3" />}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={sending}>
            Cancel
          </Button>
          <Button onClick={send} disabled={selected.size === 0 || sending}>
            {sending && <Loader2 className="animate-spin" />}
            Send{selected.size > 0 ? ` (${selected.size})` : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ShareModal;
