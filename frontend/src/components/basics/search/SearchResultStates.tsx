import { SearchX } from "lucide-react";

import { Button } from "../../ui/button";
import type { PersonResult } from "../../../services/search/searchService";
import { PersonRow } from "./PersonRow";

interface RecentSearchesProps {
  recent: PersonResult[];
  activeIndex: number;
  onSelect: (person: PersonResult) => void;
  onRemove: (person: PersonResult) => void;
  onClear: () => void;
}

/** "Recent" list shown before the user types. */
export function RecentSearches({ recent, activeIndex, onSelect, onRemove, onClear }: RecentSearchesProps) {
  return (
    <section className="pt-2">
      <div className="flex items-center justify-between px-3 pb-1">
        <h2 className="text-base font-semibold">Recent</h2>
        {recent.length > 0 && (
          <Button variant="link" size="sm" className="h-auto px-0" onClick={onClear}>
            Clear all
          </Button>
        )}
      </div>
      {recent.length === 0 ? (
        <p className="px-3 py-10 text-center text-sm text-muted-foreground">No recent searches.</p>
      ) : (
        <ul id="search-results" role="listbox" className="space-y-0.5">
          {recent.map((person, index) => (
            <PersonRow
              key={person._id}
              person={person}
              active={index === activeIndex}
              onSelect={onSelect}
              onRemove={onRemove}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

/** Placeholder rows while the first results load. */
export function SearchSkeleton() {
  return (
    <ul className="space-y-1 pt-2" aria-busy="true">
      {Array.from({ length: 6 }).map((_, index) => (
        <li key={index} className="flex items-center gap-3 px-3 py-2.5">
          <div className="size-11 animate-pulse rounded-full bg-muted" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function NoSearchResults({ term }: { term: string }) {
  return (
    <div className="flex flex-col items-center gap-2 px-3 py-14 text-center">
      <SearchX className="size-8 text-muted-foreground" />
      <p className="font-medium">No results for “{term}”</p>
      <p className="text-sm text-muted-foreground">Check the spelling or try a different username.</p>
    </div>
  );
}
