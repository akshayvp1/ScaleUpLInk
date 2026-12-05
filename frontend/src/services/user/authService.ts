import axios from "axios";
import { api } from "../../utils/axiosInterceptor";
import { store } from "../../redux/app/store";
import { signOut, updateUser } from "../../redux/features/auth/authSlice";
import { setTempUser } from "../../redux/features/auth/tempSlice";
import type { IUser, UserRole } from "../../types/auth/auth.types";
import {
  cleanUpSession,
  getApiError,
  storeSession,
  type AuthRole,
  type GoogleSignInResult,
  type InterestData,
  type MockSignUpResult,
  type RegisterCredentials,
  type SessionResponse,
  type SignInResult,
  type UpdateData,
} from "./authSession";

/** Run an API call, rethrowing failures as an Error with the server's message. */
async function call<T>(fallback: string, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    throw getApiError(error, fallback);
  }
}

interface IAuthServiceEntrepreneur {
  sendOtp(credentials: RegisterCredentials, role: AuthRole): Promise<MockSignUpResult>;
  verifyOtpSignUp(email: string, otp: string, role: AuthRole): Promise<void>;
  signIn(credentials: { email: string; password: string }): Promise<SignInResult>;
  signOut(role: AuthRole): Promise<void>;
  resendOtp(email: string, role: AuthRole): Promise<MockSignUpResult>;
  verifyGoogleToken(credential: string): Promise<GoogleSignInResult>;
  completeProfile(userData: Partial<IUser>): Promise<void>;
  entrepeneruRole(userData: Partial<IUser>): Promise<void>;
  addInterests(data: InterestData): Promise<IUser | null>;
  updateDetail(data: UpdateData): Promise<void>;
  getUserById(userId: string): Promise<IUser | null>;
}

class AuthServiceEntrepreneur implements IAuthServiceEntrepreneur {
  sendOtp(credentials: RegisterCredentials, role: AuthRole): Promise<MockSignUpResult> {
    return call("Failed to send OTP", async () => {
      const response = await api[role].post("/send-otp", credentials);
      store.dispatch(setTempUser({ tempUser: { email: credentials.email, role: role as UserRole } }));
      return response.data;
    });
  }

  resendOtp(email: string, role: AuthRole): Promise<MockSignUpResult> {
    return call("Failed to send OTP", async () => (await api[role].post("/resend-otp", { email })).data);
  }

  verifyOtpSignUp(email: string, otp: string, role: AuthRole): Promise<void> {
    return call("Invalid OTP", async () => {
      await api[role].post("/verify-otp", { email, otp });
      store.dispatch(setTempUser({ tempUser: { email, role: role as UserRole } }));
    });
  }

  signIn(credentials: { email: string; password: string }): Promise<SignInResult> {
    return call("Login failed", async () => {
      const response = await api.shared.post<SessionResponse>("/signin", credentials);
      return storeSession(response.data, "Invalid sign-in response");
    });
  }

  async logout(): Promise<void> {
    try {
      await cleanUpSession();
      await api.shared.post("/auth/signout");
      store.dispatch(signOut());
    } catch (error) {
      console.error("Logout error:", error);
      throw error;
    }
  }

  verifyGoogleToken(credential: string): Promise<GoogleSignInResult> {
    return call("Google authentication failed", async () => {
      const { user, accessToken, partialUser } = (await api.shared.post("/googleAuth", { credential })).data;
      if (!user?.email) throw new Error("Google authentication response does not contain a valid user.");

      // New Google user: complete registration/profile first.
      if (partialUser) {
        store.dispatch(setTempUser({ tempUser: user }));
        return { partialUser: true, user };
      }

      const session = storeSession(
        { user, accessToken },
        "Google authentication response is missing user role or access token.",
        { isAuthenticated: true }
      );
      return { partialUser: false, ...session };
    });
  }

  completeProfile(userData: Partial<IUser>): Promise<void> {
    return call("Failed to complete profile", async () => {
      const response = await api.investor.post<SessionResponse>("/complete-profile", { userData });
      storeSession(response.data, "Invalid profile completion response");
    });
  }

  entrepeneruRole(userData: Partial<IUser>): Promise<void> {
    return call("Failed to assign role", async () => {
      const response = await api.entrepreneur.post<SessionResponse>("/entrepreneur-role", { userData });
      storeSession(response.data, "Invalid role selection response");
    });
  }

  addInterests(data: InterestData): Promise<IUser | null> {
    return call("Failed to add interests", async () => {
      const response = await api.shared.patch<{ user?: IUser }>("/addInterests", data);
      const user = response.data.user ?? null;
      if (user) {
        store.dispatch(setTempUser({ tempUser: user }));
        store.dispatch(updateUser(user));
      }
      return user;
    });
  }

  updateDetail(data: UpdateData): Promise<void> {
    return call("Failed to update detail", async () => {
      const response = await api.shared.patch("/update-data", data);
      if (response.data.user) store.dispatch(setTempUser({ tempUser: response.data.user }));
    });
  }

  changeOldPassword(currentPassword: string, newPassword: string): Promise<void> {
    return call("Failed to change password", async () => {
      await api.shared.post("/change-old-password", { currentPassword, newPassword });
    });
  }

  signOut(role: AuthRole): Promise<void> {
    return call("Logout failed", async () => {
      await cleanUpSession();
      await api[role].post("/logout");
      store.dispatch(signOut());
    });
  }

  async getUserById(userId: string): Promise<IUser | null> {
    try {
      const response = await api.shared.get(`/users/${userId}`);
      return response.data.user as IUser;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) return null;
      throw getApiError(error, "Failed to fetch user");
    }
  }
}

export default new AuthServiceEntrepreneur();
