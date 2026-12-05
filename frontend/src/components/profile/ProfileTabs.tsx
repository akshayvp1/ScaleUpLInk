import { cn } from "../../lib/utils";

export type ProfileTab = "posts" | "about";

const TABS: { id: ProfileTab; label: string }[] = [
  { id: "posts", label: "Posts" },
  { id: "about", label: "About" },
];

interface ProfileTabsProps {
  active: ProfileTab;
  onChange: (tab: ProfileTab) => void;
}

/** Underlined Posts / About tab bar. */
export function ProfileTabs({ active, onChange }: ProfileTabsProps) {
  return (
    <div className="flex border-b border-border/70">
      {TABS.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          className={cn(
            "relative flex-1 py-3.5 text-center text-sm font-semibold transition-colors",
            active === id ? "text-primary" : "text-muted-foreground hover:text-foreground"
          )}
        >
          {label}
          {active === id && <span className="absolute inset-x-6 bottom-0 h-0.5 rounded-full bg-primary" />}
        </button>
      ))}
    </div>
  );
}

export default ProfileTabs;
