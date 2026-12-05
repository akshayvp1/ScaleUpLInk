import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import { BadgeCheck, Loader2, Search as SearchIcon, SearchX, X } from "lucide-react";

import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { UserAvatar } from "../common/UserAvatar";
import { searchService, type PeopleRole, type PersonResult } from "../../services/search/searchService";
import { addRecentSearch, clearRecentSearches, getRecentSearches, removeRecentSearch } from "../../lib/recentSearches";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { getErrorMessage } from "../../lib/apiError";
import { cn } from "../../lib/utils";

const ROLE_FILTERS: Array<{ value: PeopleRole; label: string }> = [
  { value: "all", label: "All" },
  { value: "entrepreneur", label: "Entrepreneurs" },
  { value: "investor", label: "Investors" },
];

const profilePath = (person: PersonResult) => `/profile/${person._id}`;

interface PersonRowProps {
  person: PersonResult;
  active?: boolean;
  onSelect: (person: PersonResult) => void;
  onRemove?: (person: PersonResult) => void;
}

function PersonRow({ person, active, onSelect, onRemove }: PersonRowProps) {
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

/** Instagram-style people search: recent searches, live results by @username or name, role filters. */
export default function SearchPeople() {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<PeopleRole>("all");
  const [results, setResults] = useState<PersonResult[]>([]);
  const [recent, setRecent] = useState<PersonResult[]>(getRecentSearches);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);

  const term = useDebouncedValue(query.trim(), 250);
  const searching = term.length > 0 && term !== "@";

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!searching) {
      setResults([]);
      setError(null);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    searchService
      .people(term, { role, signal: controller.signal })
      .then((people) => {
        setResults(people);
        setActiveIndex(people.length ? 0 : -1);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(getErrorMessage(err, "Search isn't available right now."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [term, role, searching]);

  const open = (person: PersonResult) => {
    setRecent(addRecentSearch(person));
    navigate(profilePath(person));
  };

  const list = searching ? results : recent;

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!list.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % list.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => (index <= 0 ? list.length - 1 : index - 1));
    } else if (event.key === "Enter" && activeIndex >= 0 && list[activeIndex]) {
      event.preventDefault();
      open(list[activeIndex]);
    } else if (event.key === "Escape") {
      setQuery("");
    }
  };

  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="sticky top-0 z-10 -mx-4 space-y-3 bg-background/95 px-4 pb-3 pt-1 backdrop-blur sm:mx-0 sm:px-0">
        <h1 className="text-2xl font-bold tracking-tight">Search</h1>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search by name or @username"
            aria-label="Search people"
            role="combobox"
            aria-expanded={list.length > 0}
            aria-controls="search-results"
            autoComplete="off"
            enterKeyHint="search"
            className="h-11 rounded-xl border-transparent bg-muted pl-10 pr-10 text-base focus-visible:bg-background sm:text-sm"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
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
              onClick={() => setRole(filter.value)}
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

      {!searching ? (
        <section className="pt-2">
          <div className="flex items-center justify-between px-3 pb-1">
            <h2 className="text-base font-semibold">Recent</h2>
            {recent.length > 0 && (
              <Button
                variant="link"
                size="sm"
                className="h-auto px-0"
                onClick={() => {
                  clearRecentSearches();
                  setRecent([]);
                }}
              >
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
                  onSelect={open}
                  onRemove={(item) => setRecent(removeRecentSearch(item._id))}
                />
              ))}
            </ul>
          )}
        </section>
      ) : error ? (
        <p className="px-3 py-10 text-center text-sm text-destructive">{error}</p>
      ) : loading && results.length === 0 ? (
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
      ) : results.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-3 py-14 text-center">
          <SearchX className="size-8 text-muted-foreground" />
          <p className="font-medium">No results for “{term}”</p>
          <p className="text-sm text-muted-foreground">Check the spelling or try a different username.</p>
        </div>
      ) : (
        <ul id="search-results" role="listbox" className="space-y-0.5 pt-2">
          {results.map((person, index) => (
            <PersonRow key={person._id} person={person} active={index === activeIndex} onSelect={open} />
          ))}
        </ul>
      )}
    </div>
  );
}
