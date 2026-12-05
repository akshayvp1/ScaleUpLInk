import { Schema, model, Types, Document } from "mongoose";

/** One row per user per UTC day; used for the admin-configured daily AI limit. */
export interface IAiUsage extends Document {
  userId: Types.ObjectId;
  day: string;
  count: number;
  createdAt: Date;
}

const aiUsageSchema = new Schema<IAiUsage>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    day: { type: String, required: true },
    count: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

aiUsageSchema.index({ userId: 1, day: 1 }, { unique: true });
// Old usage rows are not needed beyond a couple of months.
aiUsageSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 60 });

export const AiUsageModel = model<IAiUsage>("AiUsage", aiUsageSchema);
