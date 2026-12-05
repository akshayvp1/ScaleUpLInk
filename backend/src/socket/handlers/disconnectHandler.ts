import User from "../../models/userModel";
import type { SocketContext } from "../types";

/** Removes the socket from presence and from any call it was part of. */
export const registerDisconnectHandler = (
  ctx: SocketContext,
  presenceHeartbeat: ReturnType<typeof setInterval>
): void => {
  const { io, socket, userId, presence, calls } = ctx;

  socket.on("disconnect", async () => {
    clearInterval(presenceHeartbeat);
    presence.markUserOffline(userId);
    const stillOnline = presence.isUserLocallyOnline(userId);

    for (const [callId, call] of calls.activeCalls) {
      // A participant only leaves when the tab that joined the call goes
      // away; an invitee stays invited while any of their tabs is open.
      const leftAsParticipant =
        call.participants.has(userId) && call.participantSockets.get(userId) === socket.id;
      const leftAsInvitee = call.invitees.has(userId) && !stillOnline;
      if (!leftAsParticipant && !leftAsInvitee) continue;

      if (leftAsParticipant) {
        call.participants.delete(userId);
        call.participantSockets.delete(userId);
      }
      if (leftAsInvitee) call.invitees.delete(userId);

      calls.emitToCallMembers(call, "call_peer_left", { callId, userId }, userId);
      calls.endIfDeserted(call, userId);
    }

    if (!stillOnline) presence.clearPersistedOnline(userId);

    const lastSeen = new Date();
    try {
      await User.findByIdAndUpdate(userId, { lastSeen });
    } catch (error) {
      console.error("Failed to save last seen:", error);
    }

    if (!stillOnline) {
      io.emit("user_status", { userId, online: false, lastSeen });
    }
  });
};
