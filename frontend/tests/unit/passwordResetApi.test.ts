import { beforeEach, describe, expect, it, vi } from "vitest";

const post = vi.hoisted(() => vi.fn());

vi.mock("../../src/utils/axiosInterceptor", () => ({ api: { shared: { post } } }));

import passwordResetApi from "../../src/services/auth/passwordResetApi";
import { getErrorMessage } from "../../src/lib/apiError";

const EMAIL = "founder@example.com";

describe("passwordResetApi", () => {
  beforeEach(() => {
    post.mockReset();
  });

  it("requests a code and returns the server timings", async () => {
    post.mockResolvedValue({ data: { expiresInSeconds: 600, resendInSeconds: 30 } });
    await expect(passwordResetApi.requestCode(EMAIL)).resolves.toEqual({ expiresInSeconds: 600, resendInSeconds: 30 });
    expect(post).toHaveBeenCalledWith("/forgot-password", { email: EMAIL });
  });

  it("returns the reset token after verifying the code", async () => {
    post.mockResolvedValue({ data: { resetToken: "reset-token" } });
    await expect(passwordResetApi.verifyCode(EMAIL, "123456")).resolves.toBe("reset-token");
    expect(post).toHaveBeenCalledWith("/forgot-password-otp", { email: EMAIL, otp: "123456" });
  });

  it("sends the reset token with the new password", async () => {
    post.mockResolvedValue({ data: { success: true } });
    await passwordResetApi.resetPassword(EMAIL, "NewPassword1!", "reset-token");
    expect(post).toHaveBeenCalledWith("/change-password", { email: EMAIL, newPassword: "NewPassword1!", resetToken: "reset-token" });
  });

  it("passes server errors through for the page to show", async () => {
    const error = Object.assign(new Error("Request failed with status code 404"), {
      isAxiosError: true,
      response: { status: 404, data: { message: "No account found with that email" } },
    });
    post.mockImplementation(() => {
      throw error;
    });
    await expect(passwordResetApi.requestCode(EMAIL)).rejects.toBe(error);
    expect(getErrorMessage(error, "fallback")).toBe("No account found with that email");
  });
});
