import { toast } from "react-hot-toast";

import { withoutParticipant, withPeerState } from "../callSession";
import type {
  CallEndedPayload,
  CallErrorPayload,
  CallFailedPayload,
  CallPeerLeftPayload,
  CallPeerStatePayload,
  CallRejectedPayload,
  WebRtcAnswerPayload,
  WebRtcIcePayload,
  WebRtcOfferPayload,
} from "../callPayloads";
import { getPeerMediaFailureMessage } from "../rtc/mediaErrors";
import type { SignalingDeps } from "./signalingDeps";

/** Handlers for rejections, failures, departures, peer state and WebRTC relay. */
export function createCallStatusHandlers(deps: SignalingDeps) {
  const { rt, commitIncomingCall, updateActiveCall, cleanupCall, negotiator } = deps;

  function onCallRejected(payload: CallRejectedPayload) {
    if (payload.callId !== rt.callId) return;

    if (rt.activeCall?.isGroup) {
      toast.error(`${payload.name || "A participant"} declined the call.`);
      return;
    }

    toast.error(`${payload.name || "The person"} declined the call.`);
    cleanupCall();
  }

  function onCallFailed(payload: CallFailedPayload) {
    const isCurrentCall = payload.callId === rt.callId;
    const isIncomingCall = rt.incomingCall?.callId === payload.callId;

    if (!isCurrentCall && !isIncomingCall) return;

    toast.error(getPeerMediaFailureMessage(payload));

    // For a group call the remaining invitees can still accept.
    if (!isCurrentCall || rt.activeCall?.isGroup) return;

    cleanupCall();
  }

  function onCallPeerLeft(payload: CallPeerLeftPayload) {
    if (payload.callId !== rt.callId) return;

    deps.closePeer(payload.userId);
    updateActiveCall((call) => withoutParticipant(call, payload.userId));
  }

  function onCallEnded(payload: CallEndedPayload) {
    if (payload.callId !== rt.callId) {
      if (rt.incomingCall?.callId === payload.callId) {
        commitIncomingCall(null);
        toast("Missed call");
      }
      return;
    }

    toast("Call ended");
    cleanupCall();
  }

  function failWith(fallbackMessage: string) {
    return (payload: CallErrorPayload) => {
      if (payload.callId && payload.callId !== rt.callId) return;

      toast.error(payload.message || fallbackMessage);
      cleanupCall();
    };
  }

  function onCallPeerState(payload: CallPeerStatePayload) {
    if (payload.callId !== rt.callId) return;

    updateActiveCall((call) => withPeerState(call, payload));
  }

  return {
    call_rejected: onCallRejected,
    call_failed: onCallFailed,
    call_peer_left: onCallPeerLeft,
    call_ended: onCallEnded,
    call_error: failWith("Unable to start the call."),
    call_unavailable: failWith("This person is unavailable."),
    call_peer_state: onCallPeerState,
    webrtc_offer: (payload: WebRtcOfferPayload) => void negotiator.handleOffer(payload),
    webrtc_answer: (payload: WebRtcAnswerPayload) => void negotiator.handleAnswer(payload),
    webrtc_ice_candidate: (payload: WebRtcIcePayload) =>
      void negotiator.handleIceCandidate(payload),
  };
}
