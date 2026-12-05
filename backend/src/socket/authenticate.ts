import type { Socket } from "socket.io";
import User from "../models/userModel";
import AdminModel from "../models/adminModel";
import { verifyAccessToken } from "../utils/jwt";

export interface SocketIdentity {
  userId: string;
  /** Empty for admins, who have no display name. */
  userName: string;
}

const readToken = (socket: Socket): string | undefined => {
  const token =
    (socket.handshake.auth?.token as string) || (socket.handshake.query.token as string);
  return !token || token === "undefined" || token === "null" ? undefined : token;
};

/**
 * Verifies the handshake token and that the account is active. Disconnects
 * the socket and returns null when it is missing, invalid or inactive.
 */
export const authenticateSocket = async (socket: Socket): Promise<SocketIdentity | null> => {
  const token = readToken(socket);

  if (!token) {
    console.warn("Socket rejected: missing auth token");
    socket.disconnect(true);
    return null;
  }

  try {
    const decoded = await verifyAccessToken(token);
    if (!decoded?.id) throw new Error("Invalid token payload");
    const userId = decoded.id;

    if (decoded.role === "admin") {
      const admin = await AdminModel.findById(userId).select("isActive").lean();
      if (!admin?.isActive) throw new Error("Inactive account");
      return { userId, userName: "" };
    }

    const user = await User.findById(userId).select("name isActive").lean();
    if (!user?.isActive) throw new Error("Inactive account");
    return { userId, userName: user.name ?? "" };
  } catch {
    console.warn("Socket rejected: invalid or inactive auth token");
    socket.disconnect(true);
    return null;
  }
};
