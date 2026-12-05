import { injectable, inject } from "tsyringe";
import { Model, Types } from "mongoose";
import { IUser } from "../../interfaces/IUser";
import { IUserRepository } from "../entrepreneur/interface/IUserRepository";

const PROFILE_FIELDS = ["name", "contactNumber", "profileImage", "bio"] as const;

export interface ProfileUpdate {
  name?: string;
  contactNumber?: string;
  profileImage?: string;
  bio?: string;
  email: string;
}

@injectable()
class UserRepository implements IUserRepository {
  constructor(@inject("UserModel") private readonly model: Model<IUser>) {}

  async createUser(userData: Partial<IUser>): Promise<IUser> {
    try {
      const details = userData.investorDetails;
      const newUser = new this.model({
        ...userData,
        isBlocked: false,
        isPremium: userData.isPremium || false,
        plan: userData.plan || { type: "free" },
        createdAt: new Date(),
        updatedAt: new Date(),
        followers: [],
        following: [],
        interests: [],
        savedPost: [],
        isActive: true,
        investorDetails:
          userData.role === "investor" && details
            ? {
                companyName: details.companyName || "",
                companyFounded: details.companyFounded || undefined,
                companyRegistration: details.companyRegistration || undefined,
              }
            : undefined,
      });
      await newUser.save();
      return newUser;
    } catch (error) {
      throw new Error("Error creating user: " + error);
    }
  }

  async findByEmail(email: string): Promise<IUser | null> {
    try {
      return (await this.model.findOne({ email })) as IUser | null;
    } catch (error) {
      throw new Error("Error finding user by email: " + error);
    }
  }

  async findByContactNumber(contactNumber: string): Promise<IUser | null> {
    try {
      return (await this.model.findOne({ contactNumber })) as IUser | null;
    } catch (error) {
      throw new Error("Error finding user by contact number: " + error);
    }
  }

  async findUserById(id: string): Promise<IUser | null> {
    try {
      const user = await this.model.findById(id).select("-password -otp -otpExpiresAt");
      return user as unknown as IUser | null;
    } catch (error) {
      throw new Error("Error finding user by ID: " + error);
    }
  }

  async addInterests(
    email: string,
    interests: string[],
    profession?: string,
    professionRef?: Types.ObjectId,
    interestRefs?: Types.ObjectId[]
  ): Promise<IUser | null> {
    try {
      const user = await this.model
        .findOneAndUpdate(
          { email },
          {
            $addToSet: {
              interests: { $each: interests },
              ...(interestRefs?.length ? { interestRefs: { $each: interestRefs } } : {}),
            },
            ...(profession && { profession }),
            ...(professionRef && { professionRef }),
          },
          { new: true }
        )
        .select("-password");
      return user as unknown as IUser | null;
    } catch (error) {
      console.error("Error in addInterests repository:", error);
      throw error;
    }
  }

  async findUserByEmail(email: string): Promise<IUser | null> {
    return (await this.model.findOne({ email })) as IUser | null;
  }

  /** Updates only the editable profile fields that were provided. */
  async updateData(data: ProfileUpdate): Promise<IUser | null> {
    try {
      if (!data.email) throw new Error("Email is required");

      const updateQuery: Partial<IUser> = {};
      for (const field of PROFILE_FIELDS) {
        if (data[field] !== undefined) {
          updateQuery[field] = data[field] as never;
        }
      }

      const user = await this.model
        .findOneAndUpdate(
          { email: data.email },
          { $set: updateQuery },
          { new: true, runValidators: true }
        )
        .select("-password");
      return user as unknown as IUser | null;
    } catch (error) {
      console.error("Error updateData:", error);
      throw new Error("Failed to update user data");
    }
  }

  /** Used by forgot-password once the reset code has been verified. */
  async updatePassword(email: string, hashedPassword: string): Promise<boolean> {
    return this.setPassword(email, hashedPassword, "Error updating password:");
  }

  /** Used by change-password after the current password was checked. */
  async changeOldPassword(email: string, hashedNewPassword: string): Promise<boolean> {
    return this.setPassword(email, hashedNewPassword, "Error changing password:");
  }

  private async setPassword(
    email: string,
    hashedPassword: string,
    errorLabel: string
  ): Promise<boolean> {
    try {
      const user = await this.model.findOneAndUpdate(
        { email },
        { $set: { password: hashedPassword } },
        { new: true, runValidators: true }
      );
      return !!user;
    } catch (error) {
      console.error(errorLabel, error);
      return false;
    }
  }
}

export default UserRepository;
