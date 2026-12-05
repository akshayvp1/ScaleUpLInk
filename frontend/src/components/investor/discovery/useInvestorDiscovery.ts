import { useCallback, useEffect, useRef, useState } from "react";
import investorService, { type InvestorListResult } from "../../../services/investor/investorService";

export const PAGE_SIZE = 12;
export type InvestorSort = "newest" | "name" | "company";

const EMPTY_RESULT: InvestorListResult = { investors: [], total: 0, page: 1, limit: PAGE_SIZE, totalPages: 1 };

/** Debounced search, sort and paging over the investor directory. */
export function useInvestorDiscovery() {
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sort, setSortState] = useState<InvestorSort>("newest");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<InvestorListResult>(EMPTY_RESULT);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const loadInvestors = useCallback(async () => {
    // Only the latest request may update state, so fast typing can't show stale pages.
    const requestId = ++requestIdRef.current;
    setIsLoading(true);
    setError(null);
    try {
      const data = await investorService.discover({ search: debouncedSearch || undefined, sort, page, limit: PAGE_SIZE });
      if (requestId === requestIdRef.current) setResult(data);
    } catch {
      if (requestId === requestIdRef.current) setError("We couldn't load investors right now. Please try again.");
    } finally {
      if (requestId === requestIdRef.current) setIsLoading(false);
    }
  }, [debouncedSearch, sort, page]);

  useEffect(() => {
    void loadInvestors();
  }, [loadInvestors]);

  const setSort = (value: InvestorSort) => {
    setSortState(value);
    setPage(1);
  };

  return { searchTerm, setSearchTerm, sort, setSort, page, setPage, result, isLoading, error, reload: loadInvestors };
}
