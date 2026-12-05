import { Schema, model, Types, Document } from "mongoose";

export interface ISubscriptionPayment extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  /** Plan code at the time of purchase. */
  plan: string;
  planName?: string;
  durationDays?: number;
  amount: number;
  currency: string;
  paymentIntentId: string;
  status: "pending" | "paid" | "failed";
  periodStart?: Date;
  periodEnd?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const subscriptionPaymentSchema = new Schema<ISubscriptionPayment>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    plan: { type: String, required: true, lowercase: true, trim: true },
    planName: { type: String, trim: true },
    durationDays: { type: Number, min: 1 },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, default: "inr" },
    paymentIntentId: { type: String, required: true, unique: true },
    status: { type: String, enum: ["pending", "paid", "failed"], default: "pending", index: true },
    periodStart: { type: Date },
    periodEnd: { type: Date },
  },
  { timestamps: true }
);

subscriptionPaymentSchema.index({ status: 1, createdAt: -1 });

export const SubscriptionPaymentModel = model<ISubscriptionPayment>(
  "SubscriptionPayment",
  subscriptionPaymentSchema
);
