import { Loader2, UserRound } from "lucide-react";
import type { UserList } from "../../../types/chat/types";

interface ConnectionPickerProps {
  users: UserList[];
  isLoading: boolean;
  error: string;
  selectedIds: string[];
  onToggle: (userId: string) => void;
  emptyHint: string;
}

/** Multi-select list of connections with loading, error and empty states. */
export function ConnectionPicker({ users, isLoading, error, selectedIds, onToggle, emptyHint }: ConnectionPickerProps) {
  if (isLoading) {
    return (
      <div className="flex justify-center py-14">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }
  if (error) return <p className="py-10 text-center text-sm text-destructive">{error}</p>;
  if (users.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-14 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <UserRound className="h-5 w-5" />
        </div>
        <p className="text-sm font-semibold text-foreground">No connections found</p>
        <p className="max-w-xs text-xs text-muted-foreground">{emptyHint}</p>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      {users.map((user) => {
        const checked = selectedIds.includes(user._id);
        return (
          <button
            key={user._id}
            type="button"
            onClick={() => onToggle(user._id)}
            className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-colors ${
              checked ? "border-primary/50 bg-primary/5" : "border-transparent hover:bg-muted/60"
            }`}
          >
            {user.profileImage ? (
              <img src={user.profileImage} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
            ) : (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground">
                {user.name?.charAt(0)?.toUpperCase() || "?"}
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-foreground">{user.name || "Member"}</span>
              {user.profession && <span className="block truncate text-xs text-muted-foreground">{user.profession}</span>}
            </span>
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-bold ${
                checked ? "border-primary bg-primary text-primary-foreground" : "border-border text-transparent"
              }`}
            >
              ✓
            </span>
          </button>
        );
      })}
    </div>
  );
}
