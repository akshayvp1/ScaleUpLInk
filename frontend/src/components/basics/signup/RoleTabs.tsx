import { cn } from "../../../lib/utils";
import type { SignUpRole } from "./useSignUpForm";

const ROLES = ["entrepreneur", "investor"] as const;

interface RoleTabsProps {
  role: SignUpRole;
  onChange: (role: SignUpRole) => void;
}

/** Segmented control that picks the account type. */
export function RoleTabs({ role, onChange }: RoleTabsProps) {
  return (
    <div className="bg-muted grid grid-cols-2 gap-1 rounded-lg p-1" role="tablist" aria-label="Account type">
      {ROLES.map((option) => (
        <button
          key={option}
          type="button"
          role="tab"
          aria-selected={role === option}
          onClick={() => onChange(option)}
          className={cn(
            "focus-visible:ring-ring/50 rounded-md px-3 py-2 text-sm font-medium capitalize transition-colors outline-none focus-visible:ring-[3px]",
            role === option ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          )}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
