import type { Server } from "socket.io";
import type { ActiveCallSession } from "../types";

/**
 * In-memory registry of active calls for this server instance, shared by
 * every connection's call handlers.
 */
export const createCallRegistry = (io: Server) => {
  const activeCalls = new Map<string, ActiveCallSession>();

  const emitToCallMembers = (
    call: ActiveCallSession,
    event: string,
    payload: Record<string, unknown>,
    excludeUserId?: string
  ): void => {
    const memberIds = new Set([...call.participants.keys(), ...call.invitees.keys()]);
    memberIds.forEach((memberId) => {
      if (memberId !== excludeUserId) io.to(memberId).emit(event, payload);
    });
  };

  const endCallSession = (callId: string, endedBy: string): void => {
    const call = activeCalls.get(callId);
    if (!call) return;

    emitToCallMembers(call, "call_ended", { callId, endedBy });
    activeCalls.delete(callId);
  };

  /** Users currently in, or being invited to, any call. */
  const busyUserIds = (): Set<string> => {
    const busy = new Set<string>();
    for (const call of activeCalls.values()) {
      call.participants.forEach((_name, id) => busy.add(id));
      call.invitees.forEach((_name, id) => busy.add(id));
    }
    return busy;
  };

  /** Ends the call when nobody is left to talk to after `userId` left it. */
  const endIfDeserted = (call: ActiveCallSession, userId: string): void => {
    if (call.participants.size === 0 || (!call.isGroup && call.participants.size < 2)) {
      endCallSession(call.callId, userId);
    }
  };

  /** Ends the call when `userId` declined and nobody else can still join it. */
  const endIfUnanswered = (call: ActiveCallSession, userId: string): void => {
    if (call.invitees.size === 0 && call.participants.size <= 1) {
      endCallSession(call.callId, userId);
    }
  };

  return {
    activeCalls,
    get: (callId: string | undefined) => (callId ? activeCalls.get(callId) : undefined),
    emitToCallMembers,
    endCallSession,
    busyUserIds,
    endIfDeserted,
    endIfUnanswered,
  };
};

export type CallRegistry = ReturnType<typeof createCallRegistry>;
