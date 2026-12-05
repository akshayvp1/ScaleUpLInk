import bcrypt from "bcryptjs";
import { randomInt } from "crypto";
import { IUser } from "../../../interfaces/IUser";
import redisClient from "../../../config/redisConfig";
import { sendOTPEmail } from "../../../utils/emailService";
import type UserRepository from "../../../repositories/entrepreneur/userRepository";
import { sanitizeUser } from "../../../utils/sanitizeUser";
import {
  normalizeContactNumber,
  normalizeEmail,
  validateEmailPayload,
  validateOtpPayload,
  validateRegistrationPayload,
} from "../../../utils/authValidation";

const configuredOtpTtl = Number(process.env.OTP_TTL_SECONDS || 600);
const OTP_TTL_SECONDS =
  Number.isFinite(configuredOtpTtl) && configuredOtpTtl > 0 ? configuredOtpTtl : 600;

const registrationKey = (email: string) => `registration:${email}`;
const generateOtp = () => randomInt(100000, 1000000).toString();

const EXPECTED_VERIFY_ERRORS = [
  "OTP not found or expired.",
  "Invalid or expired OTP.",
  "Email already registered.",
  "Mobile number already registered.",
];

/** Rejects a mobile number that already belongs to a different account. */
const assertContactAvailable = async (
  repo: UserRepository,
  contactNumber: string,
  email: string
): Promise<void> => {
  const existingContact = await repo.findByContactNumber(contactNumber);
  if (existingContact && existingContact.email !== email) {
    throw new Error("Mobile number already registered.");
  }
};

/** Stores the pending registration in Redis and emails the OTP; rolls back on mail failure. */
const storeAndSendOtp = async (
  email: string,
  data: Record<string, unknown>,
  otp: string
): Promise<void> => {
  const key = registrationKey(email);
  await redisClient.set(key, JSON.stringify(data), { EX: OTP_TTL_SECONDS });
  try {
    await sendOTPEmail(email, otp, OTP_TTL_SECONDS);
  } catch (error) {
    await redisClient.del(key);
    throw error;
  }
};

export const startRegistration = async (
  repo: UserRepository,
  userData: Partial<IUser> & { confirmPassword?: string }
): Promise<{ message: string }> => {
  const validationError = validateRegistrationPayload(userData);
  if (validationError) throw new Error(validationError);

  const email = normalizeEmail(userData.email);
  const contactNumber = normalizeContactNumber(userData.contactNumber);
  if (await repo.findByEmail(email)) throw new Error("Email already registered.");
  await assertContactAvailable(repo, contactNumber, email);

  const {
    confirmPassword: _confirmPassword,
    companyName,
    companyFounded,
    businessRegNumber,
    ...baseData
  } = userData;

  const registrationData: Partial<IUser> = {
    ...baseData,
    name: baseData.name?.trim(),
    email,
    contactNumber,
    investorDetails:
      userData.role === "investor"
        ? {
            companyName: companyName?.trim(),
            companyFounded: Number(companyFounded),
            companyRegistration: Number(businessRegNumber),
          }
        : baseData.investorDetails,
  };

  const password = registrationData.password;
  if (!password) throw new Error("Password is required.");

  const otp = generateOtp();
  const passwordHash = await bcrypt.hash(password, 10);
  await storeAndSendOtp(
    email,
    {
      otp,
      userData: { ...registrationData, password: passwordHash },
      expiresAt: Date.now() + OTP_TTL_SECONDS * 1000,
    },
    otp
  );

  return { message: "OTP sent to email. Verify to complete registration." };
};

export const resendRegistrationOtp = async (emailValue: string): Promise<boolean> => {
  const validationError = validateEmailPayload(emailValue);
  if (validationError) throw new Error(validationError);

  const email = normalizeEmail(emailValue);
  const storedData = await redisClient.get(registrationKey(email));
  if (!storedData) throw new Error("OTP expired or invalid. Please register again.");

  const parsedData = JSON.parse(storedData);
  const newOtp = generateOtp();
  parsedData.otp = newOtp;
  parsedData.expiresAt = Date.now() + OTP_TTL_SECONDS * 1000;
  await storeAndSendOtp(email, parsedData, newOtp);

  return true;
};

export const verifyRegistrationOtp = async (
  repo: UserRepository,
  emailValue: string,
  otp: string
): Promise<{ user: IUser }> => {
  const validationError = validateOtpPayload(emailValue, otp);
  if (validationError) throw new Error(validationError);

  const email = normalizeEmail(emailValue);
  const key = registrationKey(email);

  try {
    const storedData = await redisClient.get(key);
    if (!storedData) throw new Error("OTP not found or expired.");
    const tempData = JSON.parse(storedData);
    if (tempData.otp !== otp || Date.now() > tempData.expiresAt) {
      throw new Error("Invalid or expired OTP.");
    }

    if (await repo.findByEmail(email)) throw new Error("Email already registered.");

    const contactNumber = normalizeContactNumber(tempData.userData.contactNumber);
    if (contactNumber) await assertContactAvailable(repo, contactNumber, email);

    const passwordHash = tempData.userData.password?.startsWith("$2")
      ? tempData.userData.password
      : await bcrypt.hash(tempData.userData.password, 10);

    const userData: Partial<IUser> = {
      ...tempData.userData,
      password: passwordHash,
      email,
      contactNumber,
      isBlocked: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const newUser = await repo.createUser(userData as IUser);
    await redisClient.del(key);

    return { user: sanitizeUser(newUser) as IUser };
  } catch (error) {
    const message = (error as Error | undefined)?.message;
    if (message && EXPECTED_VERIFY_ERRORS.includes(message)) throw error;
    throw new Error("OTP verification failed. Please request a new OTP.");
  }
};
