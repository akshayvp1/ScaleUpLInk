import mongoose, { Model, Schema, model } from "mongoose";
import { IUser } from "../interfaces/IUser";
import { generateUniqueUsername, usernameBase, USERNAME_PATTERN } from "../utils/username";

const UserSchema: Schema = new Schema<IUser>(
  {
    contactNumber: { type: String, sparse: true, unique: true },
    password: { type: String, required: false },
    email: { type: String, required: true, unique: true },
    profession: { type: String },
    professionRef: { type: mongoose.Schema.Types.ObjectId, ref: "Profession" },
    plan: {
      type: { type: String, enum: ["free", "premium"], default: "free" },
    },
    isActive: { type: Boolean, default: true },
    profileImage: { type: String },
    bio: { type: String },
    isPremium: { type: Boolean, default: false },
    subscription: {
      plan: { type: String, default: "free" },
      planName: { type: String },
      startedAt: { type: Date },
      currentPeriodEnd: { type: Date },
    },
    walletId: { type: mongoose.Schema.Types.ObjectId, ref: "Wallet" },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event" },
    createdAt: { type: Date, default: Date.now },
    name: { type: String, required: true },
    username: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
      match: USERNAME_PATTERN,
    },
    updatedAt: { type: Date, default: Date.now },
    role: { type: String, enum: ["entrepreneur", "investor", "admin"], required: false },
    investorDetails: {
      companyFounded: { type: Number },
      companyName: { type: String },
      companyRegistration: { type: Number },
    },
    coverImage: { type: String },
    // followers / following removed — connections now live in their own
    // "Connection" collection (requester, recipient, status). Use
    // ConnectionService.areConnected(userA, userB) / getConnections(userId)
    // instead of reading arrays off the user doc.
    interests: [{ type: String }],
    interestRefs: [{ type: mongoose.Schema.Types.ObjectId, ref: "Interest" }],
    savedPost: [{ type: mongoose.Schema.Types.ObjectId, ref: "Post" }],
    age: { type: Number },
  },
  { timestamps: true }
);

UserSchema.index({ role: 1, isActive: 1 });
// Text-ish lookups for search; usernames are already indexed by `unique`.
UserSchema.index({ name: 1 });

// Every new account gets a unique handle automatically; users can change it later.
UserSchema.pre("validate", async function assignUsername(next) {
  try {
    if (this.username) return next();
    this.username = await generateUniqueUsername(
      this.constructor as unknown as Model<{ username?: string }>,
      usernameBase(this.get("name") as string, this.get("email") as string),
      this._id
    );
    next();
  } catch (error) {
    next(error as Error);
  }
});

const UserModel = model<IUser>("User", UserSchema);

export default UserModel;