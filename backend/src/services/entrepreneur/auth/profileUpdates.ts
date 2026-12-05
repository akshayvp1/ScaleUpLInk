import { IUser } from "../../../interfaces/IUser";
import type UserRepository from "../../../repositories/entrepreneur/userRepository";
import { ITokenPayload } from "../../../utils/jwt";
import { normalizeEmail } from "../../../utils/authValidation";
import { resolveInterests, resolveProfession } from "../../../utils/onboardingCatalog";

const MAX_INTERESTS = 10;

export interface InterestsInput {
  email?: string;
  profession?: string;
  interest?: string[];
}

export interface ProfileDataInput {
  name?: string;
  contactNumber?: string;
  profileImage?: string;
  bio?: string;
  email?: string;
}

const uniqueTrimmed = (values: string[]): string[] =>
  Array.from(new Set(values.map((item) => item.trim()).filter(Boolean)));

/** Validates the onboarding selection and stores catalog-resolved profession + interests. */
export const saveUserInterests = async (
  repo: UserRepository,
  data: InterestsInput,
  user?: ITokenPayload
): Promise<IUser | null> => {
  const email = normalizeEmail(user?.email);
  if (!email) throw new Error("Unauthorized");

  const profession = data.profession?.trim();
  if (!profession) throw new Error("Please select a profession.");

  const interests = uniqueTrimmed(data.interest ?? []);
  if (interests.length === 0) {
    throw new Error("Please select at least one interest.");
  }
  if (interests.length > MAX_INTERESTS) {
    throw new Error("Please select no more than 10 interests.");
  }

  if (!(await repo.findUserByEmail(email))) throw new Error("User not found");

  const professionDoc = await resolveProfession(profession);
  const interestDocs = await resolveInterests(interests);

  return repo.addInterests(
    email,
    interestDocs.map((item) => item.label),
    professionDoc?.label ?? profession,
    professionDoc?._id,
    interestDocs.map((item) => item._id)
  );
};

/** Updates basic profile fields for the signed-in user (email always comes from the token). */
export const saveProfileData = async (
  repo: UserRepository,
  data: ProfileDataInput,
  user?: ITokenPayload
): Promise<IUser | null> => {
  const email = user?.email;
  if (!email) throw new Error("Unauthorized");

  if (!(await repo.findUserByEmail(email))) throw new Error("User not found");

  return repo.updateData({ ...data, email });
};
