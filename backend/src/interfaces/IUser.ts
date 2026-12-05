
import { Document, Types } from "mongoose";

export interface IUser extends Document {
  contactNumber: string;
  password: string;
  email: string;
  profession?: string;
  professionRef?: Types.ObjectId;
  _id: Types.ObjectId;

  plan: {
    type: "free" | "premium";
  };

  profileImage?: string;
  bio?: string;
  isPremium: boolean;
  subscription?: {
    /** "free" or the code of the purchased plan. */
    plan: string;
    planName?: string;
    startedAt?: Date;
    currentPeriodEnd?: Date;
  };
  walletId?: Types.ObjectId;
  eventId?: Types.ObjectId;
  isActive: boolean;
  createdAt: Date;
  otp: string | null;
  otpExpiresAt: Date | null;
  name: string;
  /** Unique, lowercase handle shown as @username. */
  username?: string;
  updatedAt: Date;
  role: "entrepreneur" | "investor" | "admin";

  companyName?: string;
  companyFounded?: string | number;
  businessRegNumber?: string | number;

  investorDetails?: {
    companyFounded?: number;
    companyName?: string;
    companyRegistration?: number;
  };

  coverImage?: string;
  followers: Types.ObjectId[];
  interests: Types.ObjectId[];
  interestRefs?: Types.ObjectId[];
  savedPost: Types.ObjectId[];
  following: Types.ObjectId[];
  age?: number;
  unreadCount?: number;
}
