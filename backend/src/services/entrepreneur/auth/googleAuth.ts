import { OAuth2Client } from "google-auth-library";
import { IUser } from "../../../interfaces/IUser";
import redisClient from "../../../config/redisConfig";
import type UserRepository from "../../../repositories/entrepreneur/userRepository";
import { googleSignInResult } from "../interface/IAuthService";
import { sanitizeUser } from "../../../utils/sanitizeUser";
import { normalizeEmail } from "../../../utils/authValidation";
import { issueTokens } from "./issueTokens";

const googleKey = (email: string | undefined) => `google:${email}`;
const GOOGLE_PENDING_TTL_SECONDS = 300;

/**
 * Verifies a Google ID token. Existing users get tokens; new users are parked
 * in Redis for a few minutes until they finish the profile step.
 */
export const signInWithGoogle = async (
  repo: UserRepository,
  credential: string
): Promise<googleSignInResult> => {
  try {
    const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.email) {
      throw new Error("Invalid Google credentials.");
    }

    const email = normalizeEmail(payload.email);
    const user = await repo.findByEmail(email);
    if (user) {
      const { accessToken, refreshToken } = issueTokens(user);
      return {
        user: sanitizeUser(user) as IUser,
        accessToken,
        refreshToken,
        partialUser: false,
      };
    }

    const newUser = {
      email,
      name:
        payload.name ||
        [payload.given_name, payload.family_name].filter(Boolean).join(" ") ||
        payload.email.split("@")[0],
      profileImage: payload.picture,
    };
    await redisClient.set(googleKey(newUser.email), JSON.stringify(newUser), {
      EX: GOOGLE_PENDING_TTL_SECONDS,
    });

    return { user: newUser as IUser, partialUser: true };
  } catch (error) {
    console.error("Google Sign-In Error:", error);
    throw new Error("Failed to authenticate using Google.");
  }
};

/** Creates the account for a Google user who just picked a role / filled the profile. */
export const completeGoogleProfile = async (
  repo: UserRepository,
  input: { userData: Partial<IUser> }
): Promise<{ user: IUser; accessToken: string; refreshToken: string }> => {
  try {
    const { userData } = input;
    if (!userData) throw new Error("Invalid input: userData is missing");

    const googleDataString = await redisClient.get(googleKey(userData.email));
    const googleData = googleDataString ? JSON.parse(googleDataString) : null;

    const updatedUserData: Partial<IUser> = {
      ...googleData,
      ...userData,
      isBlocked: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    if (!updatedUserData.email || !updatedUserData.name) {
      throw new Error("Email and Name are required to complete profile.");
    }

    const createdUser = await repo.createUser(updatedUserData as IUser);
    if (!createdUser) throw new Error("Failed to create user");

    const { accessToken, refreshToken } = issueTokens(createdUser);
    if (googleData) await redisClient.del(googleKey(userData.email));

    return { user: sanitizeUser(createdUser) as IUser, accessToken, refreshToken };
  } catch (error) {
    console.error("Complete Profile Error:", error);
    throw new Error(`Failed to complete profile: ${(error as Error).message}`);
  }
};
