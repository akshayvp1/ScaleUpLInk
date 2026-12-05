import { api } from "../../utils/axiosInterceptor";

/** Forgot-password endpoints. Errors are thrown as-is; use getErrorMessage() for the server's message. */
const passwordResetApi = {
  async requestCode(email: string): Promise<{ expiresInSeconds: number; resendInSeconds: number }> {
    const { data } = await api.shared.post("/forgot-password", { email });
    return { expiresInSeconds: data.expiresInSeconds ?? 600, resendInSeconds: data.resendInSeconds ?? 30 };
  },

  async verifyCode(email: string, otp: string): Promise<string> {
    const { data } = await api.shared.post("/forgot-password-otp", { email, otp });
    return data.resetToken as string;
  },

  async resetPassword(email: string, newPassword: string, resetToken: string): Promise<void> {
    await api.shared.post("/change-password", { email, newPassword, resetToken });
  },
};

export default passwordResetApi;
