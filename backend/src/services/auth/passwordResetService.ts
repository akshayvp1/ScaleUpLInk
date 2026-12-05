import bcrypt from "bcryptjs";
import { randomInt } from "crypto";
import { inject, injectable } from "tsyringe";

import redisClient from "../../config/redisConfig";
import UserRepository from "../../repositories/entrepreneur/userRepository";
import { sendOTPEmail } from "../../utils/emailService";
import { generatePasswordResetToken, verifyPasswordResetToken } from "../../utils/jwt";
import { normalizeEmail, PASSWORD_REGEX, validateEmailPayload, validateOtpPayload } from "../../utils/authValidation";
import { AppError, BadRequestError, NotFoundError } from "../../utils/error";

const configuredTtl = Number(process.env.OTP_TTL_SECONDS || 600);
export const RESET_OTP_TTL_SECONDS = Number.isFinite(configuredTtl) && configuredTtl > 0 ? configuredTtl : 600;
/** Wrong codes allowed before the code is burned and a new one must be requested. */
export const MAX_OTP_ATTEMPTS = 5;
/** Minimum gap between two reset emails for the same address. */
export const RESEND_COOLDOWN_SECONDS = 30;
const RESET_TOKEN_TTL_SECONDS = 10 * 60;

const otpKey = (email: string) => `password-reset:${email}`;
const cooldownKey = (email: string) => `password-reset:cooldown:${email}`;
const tokenKey = (email: string) => `password-reset:token:${email}`;

interface StoredOtp {
  otp: string;
  attempts: number;
}

class TooManyRequestsError extends AppError {
  constructor(message: string) {
    super(message, 429, "fail");
  }
}

export const PASSWORD_RULES_MESSAGE =
  "Password must be 8-16 characters with uppercase, lowercase, a number and one of !@#$%^&*, with no spaces.";

/**
 * Forgot-password flow: email a 6-digit code, exchange the code for a
 * short-lived single-use reset token, then set the new password with it.
 */
@injectable()
export default class PasswordResetService {
  constructor(@inject("UserRepository") private readonly users: UserRepository) {}

  async requestCode(emailValue: unknown): Promise<{ expiresInSeconds: number; resendInSeconds: number }> {
    const invalid = validateEmailPayload(emailValue);
    if (invalid) throw new BadRequestError(invalid);
    const email = normalizeEmail(emailValue);

    const user = await this.users.findByEmail(email);
    if (!user) throw new NotFoundError("No account found with this email address.");

    const waiting = await redisClient.ttl(cooldownKey(email));
    if (waiting > 0) throw new TooManyRequestsError(`Please wait ${waiting} seconds before requesting a new code.`);

    const otp = randomInt(100000, 1000000).toString();
    const stored: StoredOtp = { otp, attempts: 0 };
    await redisClient.set(otpKey(email), JSON.stringify(stored), { EX: RESET_OTP_TTL_SECONDS });
    try {
      await sendOTPEmail(email, otp, RESET_OTP_TTL_SECONDS);
    } catch (error) {
      await redisClient.del(otpKey(email));
      console.error("[password-reset] email failed:", error instanceof Error ? error.message : error);
      throw new AppError("We couldn't send the email right now. Please try again shortly.", 503);
    }
    await redisClient.set(cooldownKey(email), "1", { EX: RESEND_COOLDOWN_SECONDS });
    return { expiresInSeconds: RESET_OTP_TTL_SECONDS, resendInSeconds: RESEND_COOLDOWN_SECONDS };
  }

  async verifyCode(emailValue: unknown, otpValue: unknown): Promise<string> {
    const invalid = validateOtpPayload(emailValue, otpValue);
    if (invalid) throw new BadRequestError(invalid);
    const email = normalizeEmail(emailValue);
    const otp = String(otpValue).trim();

    const raw = await redisClient.get(otpKey(email));
    if (!raw) throw new BadRequestError("This code has expired. Request a new one.");
    const stored = JSON.parse(raw) as StoredOtp;

    if (stored.otp !== otp) {
      const attempts = (stored.attempts ?? 0) + 1;
      if (attempts >= MAX_OTP_ATTEMPTS) {
        await redisClient.del(otpKey(email));
        throw new TooManyRequestsError("Too many wrong codes. Request a new one.");
      }
      const ttl = await redisClient.ttl(otpKey(email));
      await redisClient.set(otpKey(email), JSON.stringify({ ...stored, attempts }), {
        EX: ttl > 0 ? ttl : RESET_OTP_TTL_SECONDS,
      });
      throw new BadRequestError(`Incorrect code. ${MAX_OTP_ATTEMPTS - attempts} attempt(s) left.`);
    }

    await redisClient.del(otpKey(email));
    const token = generatePasswordResetToken(email);
    // Only the latest token is accepted, and only once.
    await redisClient.set(tokenKey(email), token, { EX: RESET_TOKEN_TTL_SECONDS });
    return token;
  }

  async resetPassword(emailValue: unknown, newPassword: unknown, resetToken: unknown): Promise<void> {
    if (typeof resetToken !== "string" || !resetToken) throw new BadRequestError("Reset session is missing. Start again.");
    if (typeof newPassword !== "string" || !PASSWORD_REGEX.test(newPassword)) throw new BadRequestError(PASSWORD_RULES_MESSAGE);
    const email = normalizeEmail(emailValue);

    const payload = await verifyPasswordResetToken(resetToken).catch(() => null);
    const current = await redisClient.get(tokenKey(email));
    if (!payload || payload.email !== email || current !== resetToken) {
      throw new BadRequestError("This reset link has expired. Request a new code.");
    }

    const user = await this.users.findByEmail(email);
    if (!user) throw new NotFoundError("No account found with this email address.");
    if (user.password && (await bcrypt.compare(newPassword, user.password))) {
      throw new BadRequestError("Choose a password you haven't used for this account.");
    }

    const updated = await this.users.updatePassword(email, await bcrypt.hash(newPassword, 10));
    if (!updated) throw new AppError("Couldn't update the password. Please try again.");
    await redisClient.del(tokenKey(email));
  }
}
