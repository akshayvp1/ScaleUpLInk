import { Schema, model, Types, Document } from "mongoose";
import { PLAN_CODE_PATTERN } from "../constants/subscription";

export interface ISubscriptionPlan extends Document {
  _id: Types.ObjectId;
  code: string;
  name: string;
  description: string;
  /** Price in the platform currency's main unit (e.g. rupees). */
  price: number;
  currency: string;
  durationDays: number;
  features: string[];
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const subscriptionPlanSchema = new Schema<ISubscriptionPlan>(
  {
    code: { type: String, required: true, unique: true, lowercase: true, trim: true, match: PLAN_CODE_PATTERN },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    description: { type: String, trim: true, maxlength: 240, default: "" },
    price: { type: Number, required: true, min: 1, max: 1_000_000 },
    currency: { type: String, required: true, lowercase: true, default: "inr" },
    durationDays: { type: Number, required: true, min: 1, max: 3650 },
    features: { type: [{ type: String, trim: true, maxlength: 120 }], default: [] },
    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

subscriptionPlanSchema.index({ isActive: 1, sortOrder: 1 });

export const SubscriptionPlanModel = model<ISubscriptionPlan>("SubscriptionPlan", subscriptionPlanSchema);
