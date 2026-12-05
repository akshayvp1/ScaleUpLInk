export interface PersonSearchResult {
  _id: string;
  name: string;
  username?: string;
  profileImage?: string;
  role?: string;
  profession?: string;
  isPremium: boolean;
}

export interface ISearchRepository {
  searchPeople(query: string, currentUserId: string, limit: number, role?: "entrepreneur" | "investor"): Promise<PersonSearchResult[]>;
  findIdByUsername(username: string): Promise<string | null>;
  isUsernameTaken(username: string, excludeUserId: string): Promise<boolean>;
  setUsername(userId: string, username: string): Promise<void>;
}
