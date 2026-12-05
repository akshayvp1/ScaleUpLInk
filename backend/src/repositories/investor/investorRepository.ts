import { injectable, inject } from "tsyringe";
import { FilterQuery, Model } from "mongoose";
import { IUser } from "../../interfaces/IUser";
import {
  IInvestorRepository,
  InvestorListOptions,
  InvestorListResult,
} from "../investor/interface/IInvestorRepository";

const escapeRegex = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const LIST_FIELDS =
  "_id name profileImage coverImage bio profession role investorDetails interests age createdAt";

const toOptionalNumber = (value: unknown): number | undefined =>
  value ? Number(value) : undefined;

/** Normalises investor company details; non-investors get none. */
const buildInvestorDetails = (userData: Partial<IUser>) =>
  userData.role === "investor" && userData.investorDetails
    ? {
        companyName: userData.investorDetails.companyName || "",
        companyFounded: toOptionalNumber(userData.investorDetails.companyFounded),
        companyRegistration: toOptionalNumber(userData.investorDetails.companyRegistration),
      }
    : undefined;

const buildSort = (sort: InvestorListOptions["sort"]): Record<string, 1 | -1> => {
  if (sort === "name") return { name: 1 };
  if (sort === "company") return { "investorDetails.companyName": 1, name: 1 };
  return { createdAt: -1 };
};

@injectable()
class InvestorRepository implements IInvestorRepository {
  constructor(@inject("UserModel") private readonly model: Model<IUser>) {}

  async createUser(userData: Partial<IUser>): Promise<IUser> {
    try {
      const newUser = new this.model({
        ...userData,
        isBlocked: false,
        isPremium: userData.isPremium || false,
        plan: userData.plan || "free",
        createdAt: new Date(),
        updatedAt: new Date(),
        followers: [],
        following: [],
        interests: [],
        savedPost: [],
        isActive: true,
        investorDetails: buildInvestorDetails(userData),
      });
      await newUser.save();
      return newUser.toObject() as IUser;
    } catch (error) {
      throw new Error("Error creating user: " + error);
    }
  }

  /** Active investors, optionally searched and sorted, paginated (max 50 per page). */
  async listInvestors(options: InvestorListOptions): Promise<InvestorListResult> {
    const { search, sort = "newest" } = options;
    const page = Math.max(1, options.page);
    const limit = Math.min(50, Math.max(1, options.limit));

    const filters: FilterQuery<IUser> = { role: "investor", isActive: true };
    if (options.excludeId) {
      filters._id = { $ne: options.excludeId };
    }

    const trimmed = search?.trim();
    if (trimmed) {
      const regex = new RegExp(escapeRegex(trimmed), "i");
      filters.$or = [
        { name: regex },
        { profession: regex },
        { bio: regex },
        { "investorDetails.companyName": regex },
      ];
    }

    const [investors, total] = await Promise.all([
      this.model
        .find(filters)
        .select(LIST_FIELDS)
        .sort(buildSort(sort))
        .skip((page - 1) * limit)
        .limit(limit)
        .lean<IUser[]>(),
      this.model.countDocuments(filters),
    ]);

    return { investors, total };
  }

  async findInvestorById(id: string): Promise<IUser | null> {
    try {
      const investor = await this.model.findById(id).select("-password");
      return investor as IUser | null;
    } catch (error) {
      throw new Error("Error finding investor by ID: " + error);
    }
  }
}

export default InvestorRepository;
