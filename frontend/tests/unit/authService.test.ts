import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  sharedPost: vi.fn(),
  investorPost: vi.fn(),
  entrepreneurPost: vi.fn(),
  dispatch: vi.fn(),
}));

vi.mock("../../src/utils/axiosInterceptor", () => ({
  api: {
    shared: { post: mocks.sharedPost },
    investor: { post: mocks.investorPost },
    entrepreneur: { post: mocks.entrepreneurPost },
  },
}));

vi.mock("../../src/redux/app/store", () => ({
  store: { dispatch: mocks.dispatch },
}));

import authService from "../../src/services/user/authService";

describe("user auth service", () => {
  beforeEach(() => {
    mocks.sharedPost.mockReset();
    mocks.investorPost.mockReset();
    mocks.entrepreneurPost.mockReset();
    mocks.dispatch.mockReset();
  });

  it("signs in through the shared endpoint and uses the returned role", async () => {
    mocks.sharedPost.mockResolvedValue({
      data: {
        accessToken: "access-token",
        user: {
          email: "investor@example.com",
          role: "investor",
        },
      },
    });

    const result = await authService.signIn({
      email: "investor@example.com",
      password: "secret",
    });

    expect(mocks.sharedPost).toHaveBeenCalledWith("/signin", {
      email: "investor@example.com",
      password: "secret",
    });
    expect(result.user.role).toBe("investor");
    expect(mocks.dispatch).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        type: "auth/signIn",
        payload: expect.objectContaining({
          email: "investor@example.com",
          role: "investor",
          token: "access-token",
        }),
      })
    );
  });

  it("preserves the selected role while sending an OTP", async () => {
    mocks.investorPost.mockResolvedValue({
      data: { status: 200, message: "OTP sent" },
    });

    await authService.sendOtp(
      {
        name: "Test User",
        email: "investor@example.com",
        password: "secret",
        role: "investor",
      },
      "investor"
    );

    expect(mocks.investorPost).toHaveBeenCalledWith("/send-otp", {
      name: "Test User",
      email: "investor@example.com",
      password: "secret",
      role: "investor",
    });
    expect(mocks.dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "tempUser/setTempUser",
        payload: {
          tempUser: { email: "investor@example.com", role: "investor" },
        },
      })
    );
  });

  it("surfaces profile-completion failures", async () => {
    mocks.investorPost.mockRejectedValue({
      isAxiosError: true,
      response: { data: { message: "Email and Name are required" } },
    });

    await expect(
      authService.completeProfile({ email: "investor@example.com" })
    ).rejects.toThrow("Email and Name are required");
  });
});
