import { socket } from "../../../socket/socket";
import type { CallRuntime } from "../callRuntime";
import type {
  WebRtcAnswerPayload,
  WebRtcIcePayload,
  WebRtcOfferPayload,
} from "../callPayloads";

export interface Negotiator {
  makeOffer: (peerId: string) => Promise<void>;
  handleOffer: (payload: WebRtcOfferPayload) => Promise<void>;
  handleAnswer: (payload: WebRtcAnswerPayload) => Promise<void>;
  handleIceCandidate: (payload: WebRtcIcePayload) => Promise<void>;
}

async function flushPendingIce(rt: CallRuntime, peerId: string, peer: RTCPeerConnection) {
  const pending = rt.pendingIce.get(peerId);
  if (!pending?.length) return;

  rt.pendingIce.delete(peerId);

  for (const candidate of pending) {
    try {
      await peer.addIceCandidate(candidate);
    } catch {
      // Ignore stale candidates from a previous negotiation.
    }
  }
}

/**
 * WebRTC "perfect negotiation": the peer with the lower user id is polite and
 * rolls back on offer collisions; renegotiations requested mid-negotiation are
 * queued and replayed once the signalling state is stable again.
 */
export function createNegotiator(
  rt: CallRuntime,
  getPeer: (peerId: string) => RTCPeerConnection
): Negotiator {
  const replayPendingOffer = (peerId: string) => {
    if (!rt.pendingRenegotiation.has(peerId)) return;
    rt.pendingRenegotiation.delete(peerId);
    void makeOffer(peerId);
  };

  async function makeOffer(peerId: string) {
    const callId = rt.callId;
    if (!callId || !peerId || peerId === rt.selfId) return;

    const peer = getPeer(peerId);

    if (rt.makingOffer.has(peerId) || peer.signalingState !== "stable") {
      rt.pendingRenegotiation.add(peerId);
      return;
    }

    rt.makingOffer.add(peerId);

    try {
      const offer = await peer.createOffer();

      if (peer.signalingState !== "stable") {
        rt.pendingRenegotiation.add(peerId);
        return;
      }

      await peer.setLocalDescription(offer);
      socket.emit("webrtc_offer", { callId, targetUserId: peerId, sdp: offer });
    } catch (error) {
      if (peer.signalingState !== "stable") {
        rt.pendingRenegotiation.add(peerId);
      }

      console.error("Failed to create WebRTC offer:", error);
    } finally {
      rt.makingOffer.delete(peerId);

      if (peer.signalingState === "stable") replayPendingOffer(peerId);
    }
  }

  async function handleOffer(payload: WebRtcOfferPayload) {
    if (payload.callId !== rt.callId) return;

    const peerId = payload.fromUserId;
    const peer = getPeer(peerId);
    const polite = rt.selfId < peerId;
    const offerCollision =
      rt.makingOffer.has(peerId) || peer.signalingState !== "stable";
    const ignoreOffer = !polite && offerCollision;

    rt.ignoreOffer.set(peerId, ignoreOffer);
    if (ignoreOffer) return;

    try {
      if (offerCollision) {
        rt.pendingRenegotiation.add(peerId);

        if (peer.signalingState !== "stable") {
          await peer.setLocalDescription({ type: "rollback" });
        }
      }

      await peer.setRemoteDescription(new RTCSessionDescription(payload.sdp));
      rt.ignoreOffer.delete(peerId);
      await flushPendingIce(rt, peerId, peer);

      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);

      socket.emit("webrtc_answer", {
        callId: payload.callId,
        targetUserId: peerId,
        sdp: answer,
      });

      replayPendingOffer(peerId);
    } catch (error) {
      console.error("Failed to handle WebRTC offer:", error);
    }
  }

  async function handleAnswer(payload: WebRtcAnswerPayload) {
    if (payload.callId !== rt.callId) return;

    try {
      const peer = rt.peers.get(payload.fromUserId);
      if (!peer) return;

      await peer.setRemoteDescription(new RTCSessionDescription(payload.sdp));
      rt.ignoreOffer.delete(payload.fromUserId);
      await flushPendingIce(rt, payload.fromUserId, peer);
      replayPendingOffer(payload.fromUserId);
    } catch (error) {
      console.error("Failed to handle WebRTC answer:", error);
    }
  }

  async function handleIceCandidate(payload: WebRtcIcePayload) {
    if (payload.callId !== rt.callId) return;
    if (rt.ignoreOffer.get(payload.fromUserId)) return;

    const peer = rt.peers.get(payload.fromUserId);

    if (peer?.remoteDescription) {
      try {
        await peer.addIceCandidate(payload.candidate);
      } catch (error) {
        console.error("Failed to add ICE candidate:", error);
      }
      return;
    }

    // Candidates can arrive before the remote description; apply them later.
    const pending = rt.pendingIce.get(payload.fromUserId) ?? [];
    pending.push(payload.candidate);
    rt.pendingIce.set(payload.fromUserId, pending);
  }

  return { makeOffer, handleOffer, handleAnswer, handleIceCandidate };
}
