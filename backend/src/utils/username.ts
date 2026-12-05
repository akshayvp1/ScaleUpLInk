import mongoose, { Model } from "mongoose";
import { BadRequestError } from "./error";

/**
 * Usernames work like Instagram handles: 3–30 characters, lowercase letters,
 * numbers, dots and underscores; no leading/trailing dot and no "..".
 */
export const USERNAME_PATTERN = /^(?!.*\.\.)(?!\.)(?!.*\.$)[a-z0-9._]{3,30}$/;

const RESERVED = new Set([
  "admin", "administrator", "root", "support", "help", "settings", "api", "login", "signin", "signup",
  "register", "logout", "home", "feed", "events", "event", "chat", "messages", "notifications", "search",
  "profile", "subscription", "premium", "news", "investors", "scaleup", "scaleuplink", "me", "null", "undefined",
]);

export const normalizeUsername = (value: unknown): string =>
  typeof value === "string" ? value.trim().replace(/^@/, "").toLowerCase() : "";

/** Returns a user-facing problem with the handle, or null when it is valid. */
export const usernameProblem = (username: string): string | null => {
  if (username.length < 3) return "Username must be at least 3 characters";
  if (username.length > 30) return "Username can be at most 30 characters";
  if (!USERNAME_PATTERN.test(username)) {
    return "Use only lowercase letters, numbers, dots and underscores (no dot at the start or end)";
  }
  if (RESERVED.has(username)) return "This username is reserved";
  return null;
};

export const assertValidUsername = (value: unknown): string => {
  const username = normalizeUsername(value);
  const problem = usernameProblem(username);
  if (problem) throw new BadRequestError(problem);
  return username;
};

/** Turns a display name or email into a handle-shaped base, e.g. "Priya Shah" → "priya.shah". */
export const usernameBase = (name?: string | null, email?: string | null): string => {
  const source = (name && name.trim()) || (email ? email.split("@")[0] : "") || "member";
  let base = source
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, ".")
    .replace(/[^a-z0-9._]/g, "")
    .replace(/\.{2,}/g, ".")
    .replace(/^[._]+|[._]+$/g, "")
    .slice(0, 24);
  if (base.length < 3) base = `${base}member`.slice(0, 24);
  if (RESERVED.has(base)) base = `${base}.user`;
  return base;
};

type UserLike = { username?: string };

/** Finds a free handle starting from `base`, adding a numeric suffix when taken. */
export const generateUniqueUsername = async (
  model: Model<UserLike>,
  base: string,
  excludeId?: unknown
): Promise<string> => {
  const taken = async (candidate: string) =>
    Boolean(await model.exists(excludeId ? { username: candidate, _id: { $ne: excludeId } } : { username: candidate }));

  if (!(await taken(base))) return base;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const suffix = attempt < 10 ? String(attempt + 1) : String(Math.floor(1000 + Math.random() * 9000));
    const candidate = `${base.slice(0, 30 - suffix.length - 1)}.${suffix}`.replace(/\.\./g, ".");
    if (!(await taken(candidate))) return candidate;
  }
  return `${base.slice(0, 20)}.${Date.now().toString(36)}`;
};

/** Gives every existing account a username (runs once at startup; cheap when nothing is missing). */
export const backfillUsernames = async (): Promise<void> => {
  // Looked up by name to avoid a circular import with the user model's hooks.
  const UserModel = mongoose.model<{ name?: string; email?: string; username?: string }>("User");
  const missing = await UserModel.find({ $or: [{ username: { $exists: false } }, { username: null }, { username: "" }] })
    .select("name email")
    .lean();
  if (!missing.length) return;

  for (const user of missing) {
    const username = await generateUniqueUsername(
      UserModel as unknown as Model<UserLike>,
      usernameBase(user.name, user.email),
      user._id
    );
    await UserModel.updateOne({ _id: user._id }, { $set: { username } });
  }
  console.log(`[users] Assigned usernames to ${missing.length} existing account(s).`);
};
