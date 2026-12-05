import { useEffect, useState, type KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";

import { searchService, type PeopleRole, type PersonResult } from "../../../services/search/searchService";
import { addRecentSearch, clearRecentSearches, getRecentSearches, removeRecentSearch } from "../../../lib/recentSearches";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import { getErrorMessage } from "../../../lib/apiError";

const profilePath = (person: PersonResult) => `/profile/${person._id}`;

/** Debounced people search with recent searches and keyboard navigation. */
export function usePeopleSearch() {
  const navigate = useNavigate();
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

  return {
    query,
    setQuery,
    role,
    setRole,
    term,
    searching,
    results,
    recent,
    loading,
    error,
    activeIndex,
    hasList: list.length > 0,
    open,
    onKeyDown,
    removeRecent: (person: PersonResult) => setRecent(removeRecentSearch(person._id)),
    clearRecent: () => {
      clearRecentSearches();
      setRecent([]);
    },
  };
}
