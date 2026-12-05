import { injectable, inject } from "tsyringe";
import { FilterQuery, Model, Types } from "mongoose";

import { AdminStats, IAdminManageRepository } from "./interface/IAdminManageRepository";
import { IUser } from "../../interfaces/IUser";
import { IPost } from "../../interfaces/IPost";
import { IStory } from "../../interfaces/IStory";
import { EventDocument } from "../../interfaces/IEvent";
import { Post } from "../../models/postModel";
import { BookingsModel } from "../../models/bookingModel";
import { SubscriptionPaymentModel } from "../../models/subscriptionPaymentModel";
import { EVENT_STATUSES } from "../../constants/eventStatus";
import { PageQuery } from "../../utils/pagination";

/** Never send credentials or OTP state to the admin client. */
const SAFE_USER_FIELDS = "-password -otp -otpExpiresAt";
const MONTHS_OF_REVENUE = 6;

const monthKey = (year: number, month: number) => `${year}-${String(month).padStart(2, "0")}`;

@injectable()
class AdminManageRepository implements IAdminManageRepository {
  constructor(
    @inject("UserModel") private readonly userModel: Model<IUser>,
    @inject("EventModel") private readonly eventModel: Model<EventDocument>,
    @inject("PostModel") private readonly postModel: typeof Post,
    @inject("StoryModel") private readonly storyModel: Model<IStory>
  ) {}

  async listUsers(filter: FilterQuery<IUser>, { skip, limit }: PageQuery): Promise<{ items: IUser[]; total: number }> {
    const [items, total] = await Promise.all([
      this.userModel.find(filter).select(SAFE_USER_FIELDS).sort({ createdAt: -1 }).skip(skip).limit(limit).lean<IUser[]>(),
      this.userModel.countDocuments(filter),
    ]);
    return { items, total };
  }

  async setUserActive(userId: string, isActive: boolean): Promise<IUser | null> {
    return this.userModel.findByIdAndUpdate(userId, { isActive }, { new: true }).select(SAFE_USER_FIELDS);
  }

  async listEvents(
    filter: FilterQuery<EventDocument>,
    { skip, limit }: PageQuery
  ): Promise<{ items: EventDocument[]; total: number }> {
    const [items, total] = await Promise.all([
      this.eventModel
        .find(filter)
        .populate("user_id", "name username email profileImage")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean<EventDocument[]>(),
      this.eventModel.countDocuments(filter),
    ]);
    return { items, total };
  }

  async findEventById(eventId: string): Promise<EventDocument | null> {
    return this.eventModel.findById(eventId);
  }

  async updateEventReview(eventId: string, update: Partial<EventDocument>): Promise<EventDocument | null> {
    return this.eventModel.findByIdAndUpdate(eventId, { $set: update }, { new: true });
  }

  async listPosts(filter: FilterQuery<IPost>, { skip, limit }: PageQuery): Promise<{ items: IPost[]; total: number }> {
    const [items, total] = await Promise.all([
      this.postModel
        .find(filter)
        .populate("userid", "name username email profileImage role")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean<IPost[]>(),
      this.postModel.countDocuments(filter),
    ]);
    return { items, total };
  }

  async setPostStatus(postId: string, status: "active" | "hidden"): Promise<IPost | null> {
    return this.postModel.findByIdAndUpdate(postId, { status }, { new: true });
  }

  async listStories({ skip, limit }: PageQuery): Promise<{ items: unknown[]; total: number }> {
    const filter = { expiresAt: { $gt: new Date() } };
    const [items, total] = await Promise.all([
      this.storyModel
        .find(filter)
        .populate("userId", "name username email profileImage")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.storyModel.countDocuments(filter),
    ]);
    return {
      items: items.map((story) => ({ ...story, viewerCount: story.viewers?.length ?? 0, viewers: undefined })),
      total,
    };
  }

  async deleteStory(storyId: string): Promise<boolean> {
    return Boolean(await this.storyModel.findByIdAndDelete(storyId));
  }

  async listSubscriptionPayments({ skip, limit }: PageQuery): Promise<{ items: unknown[]; total: number }> {
    const filter = { status: "paid" };
    const [items, total] = await Promise.all([
      SubscriptionPaymentModel.find(filter)
        .populate("userId", "name username email profileImage role")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      SubscriptionPaymentModel.countDocuments(filter),
    ]);
    return { items, total };
  }

  async getStats(now = new Date()): Promise<AdminStats> {
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const revenueStart = new Date(now.getFullYear(), now.getMonth() - (MONTHS_OF_REVENUE - 1), 1);
    const notAdmin = { role: { $ne: "admin" } };

    const [
      total,
      entrepreneurs,
      investors,
      blocked,
      premium,
      newThisMonth,
      posts,
      hiddenPosts,
      activeStories,
      eventCounts,
      subscriptionTotals,
      ticketTotals,
      subscriptionMonthly,
      ticketMonthly,
      topHosts,
      recentUsers,
    ] = await Promise.all([
      this.userModel.countDocuments(notAdmin),
      this.userModel.countDocuments({ role: "entrepreneur" }),
      this.userModel.countDocuments({ role: "investor" }),
      this.userModel.countDocuments({ ...notAdmin, isActive: false }),
      this.userModel.countDocuments({ "subscription.currentPeriodEnd": { $gt: now } }),
      this.userModel.countDocuments({ ...notAdmin, createdAt: { $gte: monthStart } }),
      this.postModel.countDocuments({}),
      this.postModel.countDocuments({ status: "hidden" }),
      this.storyModel.countDocuments({ expiresAt: { $gt: now } }),
      this.eventModel.aggregate<{ _id: string; count: number }>([{ $group: { _id: "$eventStatus", count: { $sum: 1 } } }]),
      SubscriptionPaymentModel.aggregate<{ total: number }>([
        { $match: { status: "paid" } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      BookingsModel.aggregate<{ total: number }>([
        { $match: { paymentStatus: "paid" } },
        { $group: { _id: null, total: { $sum: "$totalAmount" } } },
      ]),
      SubscriptionPaymentModel.aggregate<{ _id: { y: number; m: number }; total: number }>([
        { $match: { status: "paid", createdAt: { $gte: revenueStart } } },
        { $group: { _id: { y: { $year: "$createdAt" }, m: { $month: "$createdAt" } }, total: { $sum: "$amount" } } },
      ]),
      BookingsModel.aggregate<{ _id: { y: number; m: number }; total: number }>([
        { $match: { paymentStatus: "paid", createdAt: { $gte: revenueStart } } },
        { $group: { _id: { y: { $year: "$createdAt" }, m: { $month: "$createdAt" } }, total: { $sum: "$totalAmount" } } },
      ]),
      this.eventModel.aggregate<{ _id: Types.ObjectId; events: number; name: string; profileImage?: string }>([
        { $group: { _id: "$user_id", events: { $sum: 1 } } },
        { $sort: { events: -1 } },
        { $limit: 5 },
        { $lookup: { from: this.userModel.collection.name, localField: "_id", foreignField: "_id", as: "user" } },
        { $unwind: "$user" },
        { $project: { events: 1, name: "$user.name", profileImage: "$user.profileImage" } },
      ]),
      this.userModel
        .find(notAdmin)
        .select("name username email role profileImage createdAt")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean<IUser[]>(),
    ]);

    const events = Object.fromEntries(EVENT_STATUSES.map((status) => [status, 0])) as Record<string, number>;
    let eventTotal = 0;
    for (const row of eventCounts) {
      events[row._id] = row.count;
      eventTotal += row.count;
    }

    const monthly: AdminStats["revenue"]["monthly"] = [];
    for (let offset = MONTHS_OF_REVENUE - 1; offset >= 0; offset -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const key = monthKey(date.getFullYear(), date.getMonth() + 1);
      const find = (rows: Array<{ _id: { y: number; m: number }; total: number }>) =>
        rows.find((row) => monthKey(row._id.y, row._id.m) === key)?.total ?? 0;
      monthly.push({ month: key, subscriptions: find(subscriptionMonthly), tickets: find(ticketMonthly) });
    }

    const subscriptionRevenue = subscriptionTotals[0]?.total ?? 0;
    const ticketRevenue = ticketTotals[0]?.total ?? 0;

    return {
      users: { total, entrepreneurs, investors, blocked, premium, newThisMonth },
      content: { posts, hiddenPosts, activeStories },
      events: { ...events, total: eventTotal },
      revenue: {
        currency: "inr",
        subscriptions: subscriptionRevenue,
        tickets: ticketRevenue,
        total: subscriptionRevenue + ticketRevenue,
        monthly,
      },
      topHosts: topHosts.map((host) => ({ ...host, _id: host._id.toString() })),
      recentUsers,
    };
  }
}

export default AdminManageRepository;
