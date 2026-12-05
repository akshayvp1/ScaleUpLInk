import { forwardRef, type KeyboardEvent } from "react";
import { Loader2, Search as SearchIcon, X } from "lucide-react";

import { Input } from "../../ui/input";
import type { PeopleRole } from "../../../services/search/searchService";
import { cn } from "../../../lib/utils";

const ROLE_FILTERS: Array<{ value: PeopleRole; label: string }> = [
  { value: "all", label: "All" },
  { value: "entrepreneur", label: "Entrepreneurs" },
  { value: "investor", label: "Investors" },
];

interface SearchHeaderProps {
  query: string;
  onQueryChange: (query: string) => void;
  onClear: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  loading: boolean;
  expanded: boolean;
  role: PeopleRole;
  onRoleChange: (role: PeopleRole) => void;
}

/** Sticky search box with clear button and role filter chips. */
export const SearchHeader = forwardRef<HTMLInputElement, SearchHeaderProps>(function SearchHeader(
  { query, onQueryChange, onClear, onKeyDown, loading, expanded, role, onRoleChange },
  inputRef
) {
  return (
    <div className="sticky top-0 z-10 -mx-4 space-y-3 bg-background/95 px-4 pb-3 pt-1 backdrop-blur sm:mx-0 sm:px-0">
      <h1 className="text-2xl font-bold tracking-tight">Search</h1>
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={inputRef}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Search by name or @username"
          aria-label="Search people"
          role="combobox"
          aria-expanded={expanded}
          aria-controls="search-results"
          autoComplete="off"
          enterKeyHint="search"
          className="h-11 rounded-xl border-transparent bg-muted pl-10 pr-10 text-base focus-visible:bg-background sm:text-sm"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={onClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-muted-foreground/30 p-0.5 text-background hover:bg-muted-foreground/50"
          >
            {loading ? <Loader2 className="size-3.5 animate-spin" /> : <X className="size-3.5" />}
          </button>
        )}
      </div>
      <div className="flex gap-2 overflow-x-auto" role="tablist" aria-label="Filter by role">
        {ROLE_FILTERS.map((filter) => (
          <button
            key={filter.value}
            type="button"
            role="tab"
            aria-selected={role === filter.value}
            onClick={() => onRoleChange(filter.value)}
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
              role === filter.value ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted"
            )}
          >
            {filter.label}
          </button>
        ))}
      </div>
    </div>
  );
});
