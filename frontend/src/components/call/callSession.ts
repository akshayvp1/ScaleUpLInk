import type {
  CallParticipant,
  CallSession,
} from "../../types/call/call.types";
import type { CallRuntime } from "./callRuntime";
import type {
  CallParticipantPayload,
  CallPeerJoinedPayload,
  CallPeerStatePayload,
} from "./callPayloads";

function selfParticipant(rt: CallRuntime): CallParticipant {
  return { userId: rt.selfId, name: rt.selfName, isLocal: true };
}

/** A new session that only contains the local user. */
export function createLocalSession(
  rt: CallRuntime,
  fields: Omit<CallSession, "participants" | "startedAt">
): CallSession {
  return { ...fields, participants: [selfParticipant(rt)] };
}

/** Server participant list merged with known per-peer state; self first. */
export function mergeParticipants(
  rt: CallRuntime,
  incoming: CallParticipantPayload[]
): CallParticipant[] {
  const selfId = rt.selfId;
  const participants = new Map<string, CallParticipant>();

  if (selfId) participants.set(selfId, selfParticipant(rt));

  incoming.forEach((participant) => {
    if (!participant.userId || participant.userId === selfId) return;

    const existing = rt.activeCall?.participants.find(
      (item) => item.userId === participant.userId
    );

    participants.set(participant.userId, {
      userId: participant.userId,
      name: participant.name || existing?.name || "Participant",
      muted: existing?.muted,
      cameraOff: existing?.cameraOff,
      isLocal: false,
    });
  });

  return [...participants.values()];
}

/** Marks the call active and adds (or renames) the peer that joined. */
export function withJoinedPeer(
  call: CallSession,
  payload: CallPeerJoinedPayload
): CallSession {
  const exists = call.participants.some(
    (participant) => participant.userId === payload.userId
  );

  return {
    ...call,
    status: "active",
    startedAt: call.startedAt ?? Date.now(),
    participants: exists
      ? call.participants.map((participant) =>
          participant.userId === payload.userId
            ? { ...participant, name: payload.name || participant.name }
            : participant
        )
      : [
          ...call.participants,
          { userId: payload.userId, name: payload.name || "Participant", isLocal: false },
        ],
  };
}

export function withoutParticipant(call: CallSession, userId: string): CallSession {
  return {
    ...call,
    participants: call.participants.filter(
      (participant) => participant.userId !== userId
    ),
  };
}

export function withPeerState(
  call: CallSession,
  payload: CallPeerStatePayload
): CallSession {
  return {
    ...call,
    participants: call.participants.map((participant) =>
      participant.userId === payload.userId
        ? {
            ...participant,
            ...(typeof payload.muted === "boolean" ? { muted: payload.muted } : {}),
            ...(typeof payload.cameraOff === "boolean"
              ? { cameraOff: payload.cameraOff }
              : {}),
          }
        : participant
    ),
  };
}
