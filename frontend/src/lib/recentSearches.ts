import type { PersonResult } from "../services/search/searchService";

const KEY = "search:recent";
const MAX = 12;

/** Recently opened profiles, newest first (kept on this device only, like Instagram). */
export function getRecentSearches(): PersonResult[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed) ? (parsed as PersonResult[]).filter((item) => item && typeof item._id === "string") : [];
  } catch {
    return [];
  }
}

export function addRecentSearch(person: PersonResult): PersonResult[] {
  const next = [person, ...getRecentSearches().filter((item) => item._id !== person._id)].slice(0, MAX);
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

export function removeRecentSearch(id: string): PersonResult[] {
  const next = getRecentSearches().filter((item) => item._id !== id);
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

export function clearRecentSearches(): void {
  localStorage.removeItem(KEY);
}
