import { PersonSearchResult } from "../../repositories/search/ISearchRepository";

export interface UsernameAvailability {
  username: string;
  available: boolean;
  reason?: string;
}

export interface ISearchService {
  searchPeople(query: string, currentUserId: string, limit?: number, role?: string): Promise<PersonSearchResult[]>;
  resolveUsername(value: unknown): Promise<string>;
  checkUsername(value: unknown, currentUserId: string): Promise<UsernameAvailability>;
  changeUsername(value: unknown, currentUserId: string): Promise<string>;
}
