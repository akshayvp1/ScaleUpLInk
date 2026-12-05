import { useAppSelector } from "../../../redux/hooks";

function getUserIdFromToken(token?: string | null): string {
  if (!token) return "";
  try {
    const payloadPart = token.split(".")[1] ?? "";
    const base64 = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const payload = JSON.parse(atob(padded));
    return payload.id || payload._id || "";
  } catch {
    return "";
  }
}

/** The signed-in user's id and socket token (falls back to the id inside the JWT). */
export function useChatIdentity() {
  const authUser = useAppSelector((s) => s.auth.user);
  const authToken = useAppSelector((s) => s.auth.token) || authUser?.token || "";
  const currentUserId =
    authUser?._id || authUser?.id || getUserIdFromToken(authToken) || getUserIdFromToken(authUser?.token) || "";
  return { currentUserId, authToken };
}
