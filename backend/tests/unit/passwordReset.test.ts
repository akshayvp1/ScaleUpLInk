import "reflect-metadata";
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => {
  const store = new Map<string, string>();
  const redis = {
    get: vi.fn(async (key: string) => store.get(key) ?? null),
    set: vi.fn(async (key: string, value: string) => {
      store.set(key, value);
      return "OK";
    }),
    del: vi.fn(async (key: string) => (store.delete(key) ? 1 : 0)),
    ttl: vi.fn(async (key: string) => (store.has(key) ? 30 : -2)),
  };
  return { store, redis, sendOTPEmail: vi.fn(async () => undefined) };
});

vi.mock("../../src/config/redisConfig", () => ({ default: h.redis }));
vi.mock("../../src/utils/emailService", () => ({ sendOTPEmail: h.sendOTPEmail }));
vi.mock("../../src/repositories/entrepreneur/userRepository", () => ({ default: class {} }));

import PasswordResetService, { MAX_OTP_ATTEMPTS } from "../../src/services/auth/passwordResetService";

const users = {
  findByEmail: vi.fn(),
  updatePassword: vi.fn(async () => true),
};
const service = new PasswordResetService(users as never);
const EMAIL = "founder@example.com";
const STRONG = "Str0ng!Pass";

const sentCode = () => (h.sendOTPEmail.mock.calls.at(-1) as unknown as [string, string])[1];

describe("PasswordResetService", () => {
  beforeEach(() => {
    h.store.clear();
    vi.clearAllMocks();
    users.findByEmail.mockResolvedValue({ email: EMAIL, password: undefined });
  });

  it("refuses an email with no account instead of pretending to send", async () => {
    users.findByEmail.mockResolvedValue(null);
    await expect(service.requestCode(EMAIL)).rejects.toMatchObject({ statusCode: 404 });
    expect(h.sendOTPEmail).not.toHaveBeenCalled();
  });

  it("rejects an invalid email with a 400", async () => {
    await expect(service.requestCode("not-an-email")).rejects.toMatchObject({ statusCode: 400 });
  });

  it("rate-limits resends", async () => {
    await service.requestCode(EMAIL);
    await expect(service.requestCode(EMAIL)).rejects.toMatchObject({ statusCode: 429 });
  });

  it("verifies the code, then resets the password exactly once", async () => {
    await service.requestCode(EMAIL);
    const token = await service.verifyCode(EMAIL, sentCode());

    await service.resetPassword(EMAIL, STRONG, token);
    expect(users.updatePassword).toHaveBeenCalledWith(EMAIL, expect.any(String));

    await expect(service.resetPassword(EMAIL, STRONG, token)).rejects.toMatchObject({ statusCode: 400 });
  });

  it("burns the code after too many wrong attempts", async () => {
    await service.requestCode(EMAIL);
    const code = sentCode();
    const wrong = code === "000000" ? "111111" : "000000";
    for (let i = 1; i < MAX_OTP_ATTEMPTS; i++) {
      await expect(service.verifyCode(EMAIL, wrong)).rejects.toMatchObject({ statusCode: 400 });
    }
    await expect(service.verifyCode(EMAIL, wrong)).rejects.toMatchObject({ statusCode: 429 });
    await expect(service.verifyCode(EMAIL, code)).rejects.toThrow(/expired/);
  });

  it("enforces password rules on the server", async () => {
    await service.requestCode(EMAIL);
    const token = await service.verifyCode(EMAIL, sentCode());
    await expect(service.resetPassword(EMAIL, "weak", token)).rejects.toThrow(/8-16 characters/);
  });
});
