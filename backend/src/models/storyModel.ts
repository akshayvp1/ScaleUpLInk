import mongoose, { Schema } from "mongoose";
import { IStory } from "../interfaces/IStory";

export const STORY_LIFETIME_MS = 24 * 60 * 60 * 1000;

const StorySchema = new Schema<IStory>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  media: { type: String, required: true },
  mediaType: { type: String, enum: ["image", "video"], default: "image" },
  caption: { type: String, trim: true, maxlength: 300 },
  viewers: [{ type: Schema.Types.ObjectId, ref: "User" }],
  duration: { type: Number, required: true, default: 5, min: 1, max: 60 },
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true, default: () => new Date(Date.now() + STORY_LIFETIME_MS) },
});

// MongoDB removes stories automatically once they expire.
StorySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
StorySchema.index({ userId: 1, createdAt: -1 });

const StoryModel = mongoose.model<IStory>("Story", StorySchema);
export default StoryModel;
