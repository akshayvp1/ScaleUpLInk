// Modal to create a new group: select members from contacts, set name + description.
import { useState, type ReactNode } from "react";
import { X, Users } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { useAppSelector, useAppDispatch } from "../../redux/hooks";
import { addGroup } from "../../redux/features/chat/groupSlice";
import groupService from "../../services/chat/groupService";
import { GroupMemberPicker } from "./group/GroupMemberPicker";

const BRAND_COLOR = "var(--primary)";

interface CreateGroupModalProps {
  onClose: () => void;
  onGroupCreated: () => void;
}

function FieldLabel({ children }: { children: ReactNode }) {
  return <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{children}</label>;
}

export default function CreateGroupModal({ onClose, onGroupCreated }: CreateGroupModalProps) {
  const dispatch = useAppDispatch();
  const contacts = useAppSelector((s) => s.chat.contacts);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedMembers, setSelectedMembers] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function toggleMember(userId: string) {
    setSelectedMembers((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  }

  async function handleCreate() {
    if (!name.trim()) {
      setError("Group name is required.");
      return;
    }
    if (selectedMembers.size === 0) {
      setError("Select at least one member.");
      return;
    }

    setLoading(true);
    setError("");
    const res = await groupService.createGroup(name.trim(), description.trim(), Array.from(selectedMembers));
    setLoading(false);

    if (res.success && res.data) {
      dispatch(addGroup(res.data));
      onGroupCreated();
      onClose();
    } else {
      setError(res.message ?? "Failed to create group.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm" onClick={onClose}>
      <div
        className="mx-4 w-full max-w-md overflow-hidden rounded-2xl border border-border bg-card shadow-float"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center"
              style={{ backgroundColor: "color-mix(in srgb, var(--primary) 12%, transparent)" }}
            >
              <Users className="h-4 w-4" style={{ color: BRAND_COLOR }} />
            </div>
            <p className="font-bold text-foreground text-sm">New Group</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex max-h-[70dvh] flex-col gap-4 overflow-y-auto px-5 py-4">
          <div className="flex flex-col gap-1.5">
            <FieldLabel>Group Name</FieldLabel>
            <Input
              type="text"
              placeholder="e.g. Project Alpha"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-xl border-transparent bg-muted text-sm"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <FieldLabel>
              Description <span className="text-muted-foreground normal-case font-normal">(optional)</span>
            </FieldLabel>
            <Input
              type="text"
              placeholder="What's this group about?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="rounded-xl border-transparent bg-muted text-sm"
            />
          </div>

          <div className="flex flex-col gap-2">
            <FieldLabel>
              Add Members{" "}
              {selectedMembers.size > 0 && <span style={{ color: BRAND_COLOR }}>({selectedMembers.size} selected)</span>}
            </FieldLabel>
            <GroupMemberPicker contacts={contacts} selected={selectedMembers} onToggle={toggleMember} />
          </div>

          {error && <p className="text-xs text-destructive font-medium">{error}</p>}
        </div>

        <div className="flex justify-end gap-2 border-t border-border bg-muted/20 px-5 py-4">
          <Button variant="ghost" onClick={onClose} className="text-muted-foreground text-sm" disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={handleCreate}
            disabled={loading || !name.trim() || selectedMembers.size === 0}
            className="text-sm text-white rounded-xl px-5"
            style={{ backgroundColor: BRAND_COLOR }}
          >
            {loading ? "Creating..." : "Create Group"}
          </Button>
        </div>
      </div>
    </div>
  );
}
