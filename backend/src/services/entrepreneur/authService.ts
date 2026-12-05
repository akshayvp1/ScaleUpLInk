import bcrypt from "bcryptjs";
import { inject, injectable } from "tsyringe";
import { IUser } from "../../interfaces/IUser";
import IAuthService, { googleSignInResult } from "./interface/IAuthService";
import UserRepository from "../../repositories/entrepreneur/userRepository";
import { ITokenPayload } from "../../utils/jwt";
import { sanitizeUser } from "../../utils/sanitizeUser";
import { normalizeEmail, validateLoginPayload } from "../../utils/authValidation";
import { issueTokens } from "./auth/issueTokens";
import {
  resendRegistrationOtp,
  startRegistration,
  verifyRegistrationOtp,
} from "./auth/registrationOtp";
import { completeGoogleProfile, signInWithGoogle } from "./auth/googleAuth";
import {
  InterestsInput,
  ProfileDataInput,
  saveProfileData,
  saveUserInterests,
} from "./auth/profileUpdates";

/**
 * Registration OTP, sign-in, Google sign-in, profile updates and change-password.
 * The heavier flows live in ./auth/* and receive the repository explicitly.
 */
@injectable()
class AuthService implements IAuthService {
  constructor(@inject("UserRepository") private userRepository: UserRepository) {}

  register(
    userData: Partial<IUser> & { confirmPassword?: string }
  ): Promise<{ message: string }> {
    return startRegistration(this.userRepository, userData);
  }

  resendOtp(emailValue: string): Promise<boolean> {
    return resendRegistrationOtp(emailValue);
  }

  verifyOTP(emailValue: string, otp: string): Promise<{ user: IUser }> {
    return verifyRegistrationOtp(this.userRepository, emailValue, otp);
  }

  async signIn(
    email: string,
    password: string
  ): Promise<{
    isMatch: boolean;
    message: string;
    accessToken?: string;
    refreshToken?: string;
    user?: IUser;
  }> {
    const validationError = validateLoginPayload(email, password);
    if (validationError) throw new Error(validationError);

    try {
      const user = await this.userRepository.findByEmail(normalizeEmail(email));
      const incorrectMessage = "Incorrect email or password.";
      if (!user || !user.password) {
        return { isMatch: false, message: incorrectMessage };
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) return { isMatch: false, message: incorrectMessage };

      const { accessToken, refreshToken } = issueTokens(user);
      return {
        isMatch: true,
        message: "Verification complete",
        accessToken,
        refreshToken,
        user: sanitizeUser(user) as IUser,
      };
    } catch (error) {
      throw new Error(`Failed to verify user: ${(error as Error).message}`);
    }
  }

  googleSignIn(credential: string): Promise<googleSignInResult> {
    return signInWithGoogle(this.userRepository, credential);
  }

  setEntrepreneurRole(input: {
    userData: Partial<IUser>;
  }): Promise<{ user: IUser; accessToken: string; refreshToken: string }> {
    return completeGoogleProfile(this.userRepository, input);
  }

  async checkActiveStatus(id: string): Promise<boolean> {
    const user = await this.userRepository.findUserById(id);
    if (!user) throw new Error("error");
    return user.isActive;
  }

  addInterests(data: InterestsInput, user?: ITokenPayload): Promise<IUser | null> {
    return saveUserInterests(this.userRepository, data, user);
  }

  updateData(data: ProfileDataInput, user?: ITokenPayload): Promise<IUser | null> {
    return saveProfileData(this.userRepository, data, user);
  }

  async getUserById(id: string): Promise<IUser | null> {
    return this.userRepository.findUserById(id);
  }

  async getUser(userId: string): Promise<IUser | null> {
    try {
      return await this.userRepository.findUserById(userId);
    } catch (error) {
      console.error("Error fetching user:", error);
      return null;
    }
  }

  async changeOldPassword(
    email: string,
    currentPassword: string,
    newPassword: string
  ): Promise<boolean> {
    try {
      const user = await this.userRepository.findByEmail(email);
      if (!user || !user.password) {
        throw new Error("User not found or password not set.");
      }

      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) return false;

      const hashedNewPassword = await bcrypt.hash(newPassword, 10);
      return await this.userRepository.changeOldPassword(email, hashedNewPassword);
    } catch (error) {
      console.error("Error in changePassword:", error);
      return false;
    }
  }
}

export default AuthService;
