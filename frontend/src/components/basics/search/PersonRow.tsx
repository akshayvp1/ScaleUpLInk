import { BadgeCheck, X } from "lucide-react";

import { UserAvatar } from "../../common/UserAvatar";
import type { PersonResult } from "../../../services/search/searchService";
import { cn } from "../../../lib/utils";

interface PersonRowProps {
  person: PersonResult;
  active?: boolean;
  onSelect: (person: PersonResult) => void;
  onRemove?: (person: PersonResult) => void;
}

export function PersonRow({ person, active, onSelect, onRemove }: PersonRowProps) {
  const subtitle = [person.name, person.profession || (person.role === "investor" ? "Investor" : person.role === "entrepreneur" ? "Entrepreneur" : "")]
    .filter(Boolean)
    .join(" · ");
  return (
    <li
      role="option"
      aria-selected={active}
      className={cn("group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors", active ? "bg-muted" : "hover:bg-muted/70")}
    >
      <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => onSelect(person)}>
        <UserAvatar name={person.name} src={person.profileImage} className="size-11" />
        <span className="min-w-0">
          <span className="flex items-center gap-1 truncate text-sm font-semibold">
            {person.username ?? person.name}
            {person.isPremium && <BadgeCheck className="size-4 shrink-0 fill-primary text-primary-foreground" aria-label="Premium member" />}
          </span>
          <span className="block truncate text-sm text-muted-foreground">{subtitle}</span>
        </span>
      </button>
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${person.username ?? person.name} from recent searches`}
          className="rounded-full p-1.5 text-muted-foreground hover:bg-background hover:text-foreground"
          onClick={() => onRemove(person)}
        >
          <X className="size-4" />
        </button>
      )}
    </li>
  );
}
