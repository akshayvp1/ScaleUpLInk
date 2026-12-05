import { injectable } from "tsyringe";
import { PipelineStage, Types } from "mongoose";

import UserModel from "../../models/userModel";
import { escapeRegex } from "../../utils/pagination";
import { ISearchRepository, PersonSearchResult } from "./ISearchRepository";

@injectable()
class SearchRepository implements ISearchRepository {
  /**
   * Instagram-style people search: exact handle first, then handles that
   * start with the query, then names that start with / contain it.
   */
  async searchPeople(
    query: string,
    currentUserId: string,
    limit: number,
    role?: "entrepreneur" | "investor"
  ): Promise<PersonSearchResult[]> {
    const handle = query.replace(/^@/, "").toLowerCase();
    const safe = escapeRegex(query);
    const safeHandle = escapeRegex(handle);
    const now = new Date();

    const pipeline: PipelineStage[] = [
      {
        $match: {
          _id: { $ne: new Types.ObjectId(currentUserId) },
          isActive: { $ne: false },
          role: role ?? { $in: ["entrepreneur", "investor"] },
          $or: [
            { username: { $regex: `^${safeHandle}` } },
            { name: { $regex: safe, $options: "i" } },
            { profession: { $regex: safe, $options: "i" } },
          ],
        },
      },
      {
        $addFields: {
          rank: {
            $switch: {
              branches: [
                { case: { $eq: ["$username", handle] }, then: 0 },
                { case: { $regexMatch: { input: { $ifNull: ["$username", ""] }, regex: `^${safeHandle}` } }, then: 1 },
                { case: { $regexMatch: { input: "$name", regex: `^${safe}`, options: "i" } }, then: 2 },
                { case: { $regexMatch: { input: "$name", regex: safe, options: "i" } }, then: 3 },
              ],
              default: 4,
            },
          },
        },
      },
      { $sort: { rank: 1, name: 1 } },
      { $limit: limit },
      {
        $project: {
          _id: { $toString: "$_id" },
          name: 1,
          username: 1,
          profileImage: 1,
          role: 1,
          profession: 1,
          isPremium: { $gt: [{ $ifNull: ["$subscription.currentPeriodEnd", null] }, now] },
        },
      },
    ];

    return UserModel.aggregate<PersonSearchResult>(pipeline);
  }

  async findIdByUsername(username: string): Promise<string | null> {
    const user = await UserModel.findOne({ username, isActive: { $ne: false } }).select("_id").lean();
    return user ? String(user._id) : null;
  }

  async isUsernameTaken(username: string, excludeUserId: string): Promise<boolean> {
    return Boolean(await UserModel.exists({ username, _id: { $ne: new Types.ObjectId(excludeUserId) } }));
  }

  async setUsername(userId: string, username: string): Promise<void> {
    await UserModel.updateOne({ _id: new Types.ObjectId(userId) }, { $set: { username } }, { runValidators: true });
  }
}

export default SearchRepository;
