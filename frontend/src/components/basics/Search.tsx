import { useEffect, useRef } from "react";

import { PersonRow } from "./search/PersonRow";
import { SearchHeader } from "./search/SearchHeader";
import { NoSearchResults, RecentSearches, SearchSkeleton } from "./search/SearchResultStates";
import { usePeopleSearch } from "./search/usePeopleSearch";

/** Instagram-style people search: recent searches, live results by @username or name, role filters. */
export default function SearchPeople() {
  const inputRef = useRef<HTMLInputElement>(null);
  const search = usePeopleSearch();
  const { searching, error, loading, results, activeIndex, open } = search;

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <div className="mx-auto w-full max-w-xl">
      <SearchHeader
        ref={inputRef}
        query={search.query}
        onQueryChange={search.setQuery}
        onClear={() => {
          search.setQuery("");
          inputRef.current?.focus();
        }}
        onKeyDown={search.onKeyDown}
        loading={loading}
        expanded={search.hasList}
        role={search.role}
        onRoleChange={search.setRole}
      />

      {!searching ? (
        <RecentSearches
          recent={search.recent}
          activeIndex={activeIndex}
          onSelect={open}
          onRemove={search.removeRecent}
          onClear={search.clearRecent}
        />
      ) : error ? (
        <p className="px-3 py-10 text-center text-sm text-destructive">{error}</p>
      ) : loading && results.length === 0 ? (
        <SearchSkeleton />
      ) : results.length === 0 ? (
        <NoSearchResults term={search.term} />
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
