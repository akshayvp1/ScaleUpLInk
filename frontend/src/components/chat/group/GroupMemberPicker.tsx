import { Check } from "lucide-react";
import type { UserList } from "../../../types/chat/types";

interface GroupMemberPickerProps {
  contacts: UserList[];
  selected: Set<string>;
  onToggle: (userId: string) => void;
}

/** Checkable list of contacts for a new group. */
export function GroupMemberPicker({ contacts, selected, onToggle }: GroupMemberPickerProps) {
  return (
    <div className="flex flex-col gap-1 max-h-52 overflow-y-auto rounded-xl border border-border">
      {contacts.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-6">No contacts available</p>
      ) : (
        contacts.map((user) => {
          const isSelected = selected.has(user._id);
          return (
            <button
              key={user._id}
              type="button"
              onClick={() => onToggle(user._id)}
              className={`flex items-center gap-3 px-4 py-3 transition-colors text-left hover:bg-primary/5 ${isSelected ? "bg-primary/5" : ""}`}
            >
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                style={{ backgroundColor: "var(--primary)" }}
              >
                {user.name.substring(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">{user.name}</p>
                <p className="text-xs text-muted-foreground truncate">{user.email}</p>
              </div>
              <div
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                  isSelected ? "border-transparent" : "border-input"
                }`}
                style={isSelected ? { backgroundColor: "var(--primary)" } : {}}
              >
                {isSelected && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
              </div>
            </button>
          );
        })
      )}
    </div>
  );
}
