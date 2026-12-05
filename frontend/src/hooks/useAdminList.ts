import { useCallback, useEffect, useRef, useState } from "react";

import type { AdminListParams, Paginated } from "../services/admin/adminService";
import { getErrorMessage } from "../lib/apiError";
import { useDebouncedValue } from "./useDebouncedValue";

interface UseAdminListOptions {
  initialStatus?: string;
  initialRole?: string;
  limit?: number;
}

/**
 * Shared state for every paginated admin table: page, search (debounced),
 * status/role filters, loading and error handling, plus local row updates.
 */
export function useAdminList<T>(
  fetcher: (params: AdminListParams) => Promise<Paginated<T>>,
  { initialStatus = "all", initialRole = "all", limit = 20 }: UseAdminListOptions = {}
) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(initialStatus);
  const [role, setRole] = useState(initialRole);
  const [data, setData] = useState<Paginated<T> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const debouncedSearch = useDebouncedValue(search.trim());
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const current = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const result = await fetcher({ page, limit, search: debouncedSearch, status, role });
      if (current === requestId.current) setData(result);
    } catch (err) {
      if (current === requestId.current) setError(getErrorMessage(err, "Couldn't load data."));
    } finally {
      if (current === requestId.current) setLoading(false);
    }
  }, [fetcher, page, limit, debouncedSearch, status, role]);

  useEffect(() => {
    void load();
  }, [load]);

  // Any filter change sends the user back to page 1.
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, role]);

  const updateItem = useCallback((predicate: (item: T) => boolean, patch: (item: T) => T) => {
    setData((prev) => (prev ? { ...prev, items: prev.items.map((item) => (predicate(item) ? patch(item) : item)) } : prev));
  }, []);

  const removeItem = useCallback((predicate: (item: T) => boolean) => {
    setData((prev) =>
      prev ? { ...prev, items: prev.items.filter((item) => !predicate(item)), total: Math.max(0, prev.total - 1) } : prev
    );
  }, []);

  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    totalPages: data?.totalPages ?? 1,
    page,
    setPage,
    search,
    setSearch,
    status,
    setStatus,
    role,
    setRole,
    loading,
    error,
    reload: load,
    updateItem,
    removeItem,
  };
}
