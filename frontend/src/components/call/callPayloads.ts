import type { CallType } from "../../types/call/call.types";

/** Socket payloads exchanged by the call signalling server. */

export interface CallParticipantPayload {
  userId: string;
  name: string;
}

export interface CallCreatedPayload {
  callId: string;
  callType: CallType;
  isGroup: boolean;
  groupId?: string;
  groupName?: string;
  participants: CallParticipantPayload[];
}

export type CallJoinedPayload = CallCreatedPayload;

export interface CallPeerJoinedPayload {
  callId: string;
  userId: string;
  name: string;
}

export type CallRejectedPayload = CallPeerJoinedPayload;

export interface CallPeerLeftPayload {
  callId: string;
  userId: string;
}

export interface CallEndedPayload {
  callId: string;
  endedBy: string;
}

export interface CallErrorPayload {
  callId?: string;
  message?: string;
}

export interface CallPeerStatePayload {
  callId: string;
  userId: string;
  muted?: boolean;
  cameraOff?: boolean;
}

export type MediaFailureReason =
  | "permission_denied"
  | "device_unavailable"
  | "device_busy"
  | "unsupported"
  | "unknown";

export interface CallFailedPayload {
  callId: string;
  callType: CallType;
  userId: string;
  name: string;
  reason?: MediaFailureReason | string;
}

export interface CallHandledElsewherePayload {
  callId: string;
  action: "accepted" | "declined";
}

export interface WebRtcOfferPayload {
  callId: string;
  fromUserId: string;
  sdp: RTCSessionDescriptionInit;
}

export type WebRtcAnswerPayload = WebRtcOfferPayload;

export interface WebRtcIcePayload {
  callId: string;
  fromUserId: string;
  candidate: RTCIceCandidateInit;
}
