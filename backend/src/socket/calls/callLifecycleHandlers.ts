import type { SocketContext } from "../types";

type CallRef = { callId: string };

/** Answering, declining, leaving and ending calls, plus mute/camera state. */
export const registerCallLifecycleHandlers = (ctx: SocketContext): void => {
  const { io, socket, userId, userName, calls } = ctx;

  /** The call the user is currently being invited to, if any. */
  const invitedCall = (data: CallRef | undefined) => {
    const call = calls.get(data?.callId);
    return call?.invitees.has(userId) ? call : undefined;
  };

  socket.on("call_accept", (data: CallRef) => {
    const call = invitedCall(data);
    if (!call) return;

    call.invitees.delete(userId);
    call.participants.set(userId, userName);
    call.participantSockets.set(userId, socket.id);

    // Stop the ringing in this user's other tabs/devices.
    socket.to(userId).emit("call_handled_elsewhere", { callId: call.callId, action: "accepted" });

    const existingParticipants = [...call.participants.entries()]
      .filter(([participantId]) => participantId !== userId)
      .map(([participantId, name]) => ({ userId: participantId, name }));

    socket.emit("call_joined", {
      callId: call.callId,
      callType: call.callType,
      isGroup: call.isGroup,
      groupId: call.groupId,
      groupName: call.groupName,
      participants: existingParticipants,
    });

    existingParticipants.forEach((participant) => {
      io.to(participant.userId).emit("call_peer_joined", {
        callId: call.callId,
        userId,
        name: userName,
      });
    });
  });

  socket.on("call_reject", (data: CallRef) => {
    const call = invitedCall(data);
    if (!call) return;

    call.invitees.delete(userId);
    socket.to(userId).emit("call_handled_elsewhere", { callId: call.callId, action: "declined" });

    calls.emitToCallMembers(
      call,
      "call_rejected",
      { callId: call.callId, userId, name: userName },
      userId
    );
    calls.endIfUnanswered(call, userId);
  });

  // The invitee could not join because their microphone/camera was not
  // available or permission was denied. This must not be reported to the
  // caller as a rejection: it is a media/device failure.
  socket.on("call_media_failed", (data: CallRef & { reason?: string }) => {
    const call = invitedCall(data);
    if (!call) return;

    call.invitees.delete(userId);

    calls.emitToCallMembers(
      call,
      "call_failed",
      {
        callId: call.callId,
        callType: call.callType,
        userId,
        name: userName,
        reason: data.reason || "unknown",
      },
      userId
    );
    calls.endIfUnanswered(call, userId);
  });

  socket.on("call_leave", (data: CallRef) => {
    const call = calls.get(data?.callId);
    if (!call) return;

    call.participants.delete(userId);
    call.participantSockets.delete(userId);
    call.invitees.delete(userId);

    calls.emitToCallMembers(call, "call_peer_left", { callId: call.callId, userId }, userId);
    calls.endIfDeserted(call, userId);
  });

  socket.on("call_end", (data: CallRef) => {
    const call = calls.get(data?.callId);
    if (!call) return;
    if (!call.participants.has(userId) && !call.invitees.has(userId)) return;

    calls.endCallSession(call.callId, userId);
  });

  socket.on("call_peer_state", (data: CallRef & { muted?: boolean; cameraOff?: boolean }) => {
    const call = calls.get(data?.callId);
    if (!call || !call.participants.has(userId)) return;

    // Only forward fields the sender actually provided. Coercing a missing
    // field to false would incorrectly mark a peer's camera as on (or their
    // microphone as unmuted) when the client only toggled the other control.
    const payload: Record<string, unknown> = { callId: call.callId, userId };
    if (typeof data.muted === "boolean") payload.muted = data.muted;
    if (typeof data.cameraOff === "boolean") payload.cameraOff = data.cameraOff;

    calls.emitToCallMembers(call, "call_peer_state", payload, userId);
  });
};
