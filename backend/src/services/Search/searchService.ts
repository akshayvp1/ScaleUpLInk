import { inject, injectable } from "tsyringe";

import { ISearchService, UsernameAvailability } from "./ISearchService";
import { ISearchRepository, PersonSearchResult } from "../../repositories/search/ISearchRepository";
import { assertValidUsername, normalizeUsername, usernameProblem } from "../../utils/username";
import { ConflictError, NotFoundError } from "../../utils/error";

const MAX_QUERY_LENGTH = 60;

@injectable()
class SearchService implements ISearchService {
  constructor(@inject("SearchRepository") private readonly searchRepository: ISearchRepository) {}

  async searchPeople(query: string, currentUserId: string, limit = 20, role?: string): Promise<PersonSearchResult[]> {
    const trimmed = query.trim().slice(0, MAX_QUERY_LENGTH);
    if (!trimmed || trimmed === "@") return [];
    const roleFilter = role === "entrepreneur" || role === "investor" ? role : undefined;
    return this.searchRepository.searchPeople(trimmed, currentUserId, Math.min(Math.max(limit, 1), 50), roleFilter);
  }

  /** Maps @username to a user id for profile links like /u/priya.shah. */
  async resolveUsername(value: unknown): Promise<string> {
    const username = normalizeUsername(value);
    const id = username ? await this.searchRepository.findIdByUsername(username) : null;
    if (!id) throw new NotFoundError("No one with that username");
    return id;
  }

  async checkUsername(value: unknown, currentUserId: string): Promise<UsernameAvailability> {
    const username = normalizeUsername(value);
    const problem = usernameProblem(username);
    if (problem) return { username, available: false, reason: problem };
    const taken = await this.searchRepository.isUsernameTaken(username, currentUserId);
    return taken ? { username, available: false, reason: "That username is taken" } : { username, available: true };
  }

  async changeUsername(value: unknown, currentUserId: string): Promise<string> {
    const username = assertValidUsername(value);
    if (await this.searchRepository.isUsernameTaken(username, currentUserId)) {
      throw new ConflictError("That username is taken");
    }
    try {
      await this.searchRepository.setUsername(currentUserId, username);
    } catch (error) {
      // Two people grabbing the same handle at once: the unique index wins.
      if ((error as { code?: number }).code === 11000) throw new ConflictError("That username is taken");
      throw error;
    }
    return username;
  }
}

export default SearchService;
