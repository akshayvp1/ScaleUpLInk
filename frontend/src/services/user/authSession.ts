import axios from "axios";
import { store } from "../../redux/app/store";
import { signIn } from "../../redux/features/auth/authSlice";
import { setTempUser } from "../../redux/features/auth/tempSlice";
import { clearChat } from "../../redux/features/chat/chatSlice";
import { clearGroupChat } from "../../redux/features/chat/groupSlice";
import type { IUser } from "../../types/auth/auth.types";
import { teardownPushNotifications } from "../notification/pushClient";
import { disconnectSocket } from "../../socket/socket";

export type AuthRole = "entrepreneur" | "investor";

export interface RegisterCredentials {
  name: string;
  email: string;
  password: string;
  confirmPassword?: string;
  companyName?: string;
  companyFounded?: string;
  businessRegNumber?: string;
  contactNumber?: string;
  role: AuthRole;
}

export interface InterestData {
  email?: string;
  profession?: string;
  interest: string[];
}

export interface UpdateData {
  name: string | null;
  contactNumber?: string;
  profileImage?: string;
  bio?: string;
  email?: string;
}

export type SignInResult = { user: IUser; accessToken: string };
export type MockSignUpResult = { status: number; message: string };
export type GoogleSignInResult = { partialUser: boolean; user?: IUser; accessToken?: string };
export type SessionResponse = { accessToken: string; user: IUser };

/** Local clean-up shared by every sign-out path: push device, socket, cached chats. */
export async function cleanUpSession() {
  await teardownPushNotifications().catch(() => undefined);
  disconnectSocket();
  store.dispatch(clearChat());
  store.dispatch(clearGroupChat());
}

/** Turn an API/Axios error into an Error carrying the server's message. */
export function getApiError(error: unknown, fallback: string): Error {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; error?: string } | undefined;
    return new Error(data?.message || data?.error || fallback);
  }
  return error instanceof Error ? error : new Error(fallback);
}

/** Validate a token+user response and store it as the signed-in session. */
export function storeSession(
  data: Partial<SessionResponse>,
  invalidMessage: string,
  extra: { isAuthenticated?: boolean } = {}
): SessionResponse {
  const { accessToken, user } = data;
  if (!accessToken || !user?.role) throw new Error(invalidMessage);
  store.dispatch(signIn({ email: user.email, role: user.role, token: accessToken, ...extra, user }));
  store.dispatch(setTempUser({ tempUser: user }));
  return { accessToken, user };
}
