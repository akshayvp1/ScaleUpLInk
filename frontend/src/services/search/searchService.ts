import { api } from "../../utils/axiosInterceptor";

export type PeopleRole = "all" | "entrepreneur" | "investor";

export interface PersonResult {
  _id: string;
  name: string;
  username?: string;
  profileImage?: string;
  role?: "entrepreneur" | "investor";
  profession?: string;
  isPremium: boolean;
}

/** Backwards-compatible shape used by older components. */
export interface SearchResult {
  id: string;
  name: string;
  username?: string;
  profileImage: string;
}

export interface UsernameAvailability {
  username: string;
  available: boolean;
  reason?: string;
}

export const searchService = {
  async people(query: string, options: { role?: PeopleRole; limit?: number; signal?: AbortSignal } = {}): Promise<PersonResult[]> {
    const { data } = await api.shared.get<{ data: PersonResult[] }>("/search", {
      params: { q: query, role: options.role === "all" ? undefined : options.role, limit: options.limit ?? 20 },
      signal: options.signal,
    });
    return data.data ?? [];
  },

  /** Legacy helper: `{ name }` → results with `id`. */
  async search(params: { name: string }): Promise<SearchResult[]> {
    const people = await searchService.people(params.name);
    return people.map((person) => ({
      id: person._id,
      name: person.name,
      username: person.username,
      profileImage: person.profileImage ?? "",
    }));
  },

  async checkUsername(username: string, signal?: AbortSignal): Promise<UsernameAvailability> {
    const { data } = await api.shared.get<UsernameAvailability>("/username/check", { params: { username }, signal });
    return data;
  },

  async changeUsername(username: string): Promise<string> {
    const { data } = await api.shared.patch<{ username: string }>("/username", { username });
    return data.username;
  },

  async resolveUsername(username: string): Promise<string> {
    const { data } = await api.shared.get<{ id: string }>(`/users/by-username/${encodeURIComponent(username)}`);
    return data.id;
  },
};

export default searchService;
