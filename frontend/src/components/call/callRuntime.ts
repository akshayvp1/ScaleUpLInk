import type { CallSession, IncomingCall } from "../../types/call/call.types";

/** How long a dropped peer connection may try to recover before the call ends. */
export const PEER_RECOVERY_MS = 20_000;
/** How long to wait for the server to confirm an accepted call. */
export const JOIN_TIMEOUT_MS = 15_000;
/** How long an outgoing call rings before it is treated as unanswered. */
export const RING_TIMEOUT_MS = 45_000;
/** How long an incoming call rings before it is auto-declined. */
export const INCOMING_TIMEOUT_MS = 60_000;

/**
 * Mutable, non-rendering call state shared by the call hooks. It mirrors the
 * React state that socket and WebRTC callbacks need to read synchronously.
 */
export interface CallRuntime {
  activeCall: CallSession | null;
  incomingCall: IncomingCall | null;
  callId: string | null;
  selfId: string;
  selfName: string;
  localStream: MediaStream | null;
  isMuted: boolean;
  isCameraOff: boolean;
  peers: Map<string, RTCPeerConnection>;
  pendingIce: Map<string, RTCIceCandidateInit[]>;
  makingOffer: Set<string>;
  ignoreOffer: Map<string, boolean>;
  pendingRenegotiation: Set<string>;
  ringTimeout: number | null;
  incomingTimeout: number | null;
  cameraRequest: boolean;
  recoveringVideo: boolean;
  /** Re-acquires the camera after the OS ended the video track. */
  recoverVideo: () => void;
  /** Called when a peer connection could not recover in time. */
  connectionLost: ((peerId: string) => void) | null;
}

export function createCallRuntime(): CallRuntime {
  return {
    activeCall: null,
    incomingCall: null,
    callId: null,
    selfId: "",
    selfName: "",
    localStream: null,
    isMuted: false,
    isCameraOff: false,
    peers: new Map(),
    pendingIce: new Map(),
    makingOffer: new Set(),
    ignoreOffer: new Map(),
    pendingRenegotiation: new Set(),
    ringTimeout: null,
    incomingTimeout: null,
    cameraRequest: false,
    recoveringVideo: false,
    recoverVideo: () => {},
    connectionLost: null,
  };
}

export function getUserIdFromToken(token?: string | null): string {
  if (!token) return "";

  try {
    const payloadPart = token.split(".")[1] ?? "";
    const base64 = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const payload = JSON.parse(atob(padded)) as { id?: string; _id?: string };
    return payload.id || payload._id || "";
  } catch {
    return "";
  }
}

export function createCallId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `call_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}
