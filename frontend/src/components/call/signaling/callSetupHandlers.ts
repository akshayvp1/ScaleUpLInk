import { toast } from "react-hot-toast";

import { socket } from "../../../socket/socket";
import { startRingtone, stopRingback, stopRingtone } from "../../../services/call/ringtone";
import type { IncomingCall } from "../../../types/call/call.types";
import { INCOMING_TIMEOUT_MS } from "../callRuntime";
import { mergeParticipants, withJoinedPeer } from "../callSession";
import type {
  CallCreatedPayload,
  CallHandledElsewherePayload,
  CallJoinedPayload,
  CallPeerJoinedPayload,
} from "../callPayloads";
import type { SignalingDeps } from "./signalingDeps";

/** Handlers for ringing, joining and peers arriving. */
export function createCallSetupHandlers(deps: SignalingDeps) {
  const { rt, commitCall, commitIncomingCall, updateActiveCall, clearRingTimeout } =
    deps;

  function onCallCreated(payload: CallCreatedPayload) {
    if (payload.callId !== rt.callId) return;

    updateActiveCall((call) => ({
      ...call,
      groupName: payload.groupName ?? call.groupName,
      status: call.status === "active" ? "active" : "ringing",
      participants: mergeParticipants(rt, payload.participants),
    }));
  }

  function onCallIncoming(payload: IncomingCall) {
    const currentIncoming = rt.incomingCall;
    const currentActive = rt.activeCall;

    // Duplicate delivery of the same invite (e.g. a reconnect) must not be
    // treated as "busy" and auto-rejected.
    if (
      currentIncoming?.callId === payload.callId ||
      currentActive?.callId === payload.callId
    ) {
      return;
    }

    if (currentActive || currentIncoming) {
      socket.emit("call_reject", { callId: payload.callId });
      return;
    }

    commitIncomingCall(payload);
    startRingtone();

    rt.incomingTimeout = window.setTimeout(() => {
      if (rt.incomingCall?.callId !== payload.callId) return;

      socket.emit("call_reject", { callId: payload.callId });
      commitIncomingCall(null);
    }, INCOMING_TIMEOUT_MS);
  }

  function onCallJoined(payload: CallJoinedPayload) {
    clearRingTimeout();

    rt.callId = payload.callId;
    commitCall({
      callId: payload.callId,
      callType: payload.callType,
      isGroup: payload.isGroup,
      groupId: payload.groupId,
      groupName: payload.groupName,
      direction: "incoming",
      status: "active",
      participants: mergeParticipants(rt, payload.participants),
      startedAt: Date.now(),
    });
    commitIncomingCall(null);

    // The participants already in the call send the WebRTC offers when they
    // receive call_peer_joined; the newly joined side only answers, which
    // avoids offer glare. Don't broadcast mic/camera state here: the user has
    // not touched a control yet, and an early state message can wrongly tell
    // peers the camera is off before the video transceiver is negotiated.
  }

  function onCallPeerJoined(payload: CallPeerJoinedPayload) {
    if (payload.callId !== rt.callId) return;

    clearRingTimeout();
    stopRingback();
    updateActiveCall((call) => withJoinedPeer(call, payload));

    // Existing participants offer to the peer that just joined, giving the
    // call a deterministic negotiation direction.
    void deps.negotiator.makeOffer(payload.userId);
  }

  function onCallHandledElsewhere(payload: CallHandledElsewherePayload) {
    if (rt.incomingCall?.callId !== payload.callId) return;

    stopRingtone();
    commitIncomingCall(null);
    clearRingTimeout();
  }

  // Losing the socket means signalling is gone; end the call cleanly instead
  // of leaving a frozen "active" screen.
  function onSocketDisconnect() {
    if (!rt.activeCall && !rt.incomingCall) return;
    if (rt.activeCall) toast.error("Connection lost. The call has ended.");
    deps.cleanupCall();
  }

  return {
    call_handled_elsewhere: onCallHandledElsewhere,
    disconnect: onSocketDisconnect,
    call_created: onCallCreated,
    call_incoming: onCallIncoming,
    call_joined: onCallJoined,
    call_peer_joined: onCallPeerJoined,
  };
}
