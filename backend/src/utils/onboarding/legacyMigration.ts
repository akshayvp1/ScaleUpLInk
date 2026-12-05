import User from "../../models/userModel";
import { resolveInterests, resolveProfession } from "./catalogResolvers";

const toLegacyInterests = (value: unknown): string[] =>
  Array.isArray(value)
    ? (value as unknown[]).filter(
        (item: unknown): item is string => typeof item === "string" && item.trim() !== ""
      )
    : [];

/** Back-fills professionRef / interestRefs for users that only have the old string fields. */
export async function migrateLegacyOnboardingData(): Promise<{
  scanned: number;
  updated: number;
}> {
  const users = await User.find({
    $or: [
      { profession: { $type: "string", $ne: "" } },
      { interests: { $exists: true, $ne: [] } },
    ],
  })
    .select("email profession interests professionRef interestRefs")
    .lean();

  let updated = 0;

  for (const user of users) {
    const update: Record<string, unknown> = {};
    const legacyProfession = typeof user.profession === "string" ? user.profession : "";
    const legacyInterests = toLegacyInterests(user.interests);

    if (!user.professionRef && legacyProfession) {
      const profession = await resolveProfession(legacyProfession);
      if (profession) update.$set = { professionRef: profession._id };
    }

    if (legacyInterests.length > 0) {
      const interests = await resolveInterests(legacyInterests);
      if (interests.length > 0) {
        update.$addToSet = { interestRefs: { $each: interests.map((item) => item._id) } };
      }
    }

    if (Object.keys(update).length > 0) {
      await User.updateOne({ _id: user._id }, update);
      updated += 1;
    }
  }

  return { scanned: users.length, updated };
}
