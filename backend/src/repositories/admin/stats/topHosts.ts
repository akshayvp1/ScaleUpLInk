import { Model, Types } from "mongoose";
import { EventDocument } from "../../../interfaces/IEvent";

export interface TopHostRow {
  _id: Types.ObjectId;
  events: number;
  name: string;
  profileImage?: string;
}

/** The five users who created the most events, joined with their name and avatar. */
export const loadTopHosts = (
  eventModel: Model<EventDocument>,
  usersCollection: string
): Promise<TopHostRow[]> =>
  eventModel.aggregate<TopHostRow>([
    { $group: { _id: "$user_id", events: { $sum: 1 } } },
    { $sort: { events: -1 } },
    { $limit: 5 },
    { $lookup: { from: usersCollection, localField: "_id", foreignField: "_id", as: "user" } },
    { $unwind: "$user" },
    { $project: { events: 1, name: "$user.name", profileImage: "$user.profileImage" } },
  ]).exec();
