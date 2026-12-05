import { inject, injectable } from "tsyringe";
import { Request, Response } from "express";

import { ISearchController } from "./ISearchController";
import { ISearchService } from "../../services/Search/ISearchService";
import { AuthError, AuthErrorCode } from "../../utils/error";
import { queryString } from "../../utils/pagination";

const requireUserId = (req: Request): string => {
  const id = req.user?.id;
  if (!id) throw new AuthError(AuthErrorCode.UNAUTHENTICATED);
  return id;
};

@injectable()
class SearchController implements ISearchController {
  constructor(@inject("SearchService") private readonly searchService: ISearchService) {}

  /** GET /search?q=   (legacy: ?name=) */
  searchUsers = async (req: Request, res: Response): Promise<void> => {
    const query = queryString(req.query.q) ?? queryString(req.query.name) ?? "";
    const limit = Number.parseInt(String(req.query.limit ?? "20"), 10) || 20;
    const users = await this.searchService.searchPeople(query, requireUserId(req), limit, queryString(req.query.role));
    res.status(200).json({ success: true, data: users });
  };

  /** GET /username/check?username= */
  checkUsername = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.searchService.checkUsername(req.query.username, requireUserId(req)));
  };

  /** GET /users/by-username/:username */
  resolveUsername = async (req: Request, res: Response): Promise<void> => {
    requireUserId(req);
    res.status(200).json({ id: await this.searchService.resolveUsername(req.params.username) });
  };

  /** PATCH /username { username } */
  changeUsername = async (req: Request, res: Response): Promise<void> => {
    const username = await this.searchService.changeUsername(req.body?.username, requireUserId(req));
    res.status(200).json({ message: "Username updated", username });
  };
}

export default SearchController;
