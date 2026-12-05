import { socket } from "../../../socket/socket";
import { PEER_RECOVERY_MS, type CallRuntime } from "../callRuntime";
import { getIceServers } from "./iceServers";
import { hasLiveVideo } from "./media";

/** Watches a peer's connection state and reports it lost if it can't recover in time. */
function watchConnection(rt: CallRuntime, peer: RTCPeerConnection, peerId: string) {
  let lostTimer: number | null = null;

  const clearLostTimer = () => {
    if (lostTimer !== null) window.clearTimeout(lostTimer);
    lostTimer = null;
  };

  peer.onconnectionstatechange = () => {
    const state = peer.connectionState;

    if (state === "connected" || state === "closed") {
      clearLostTimer();
      return;
    }

    if (state === "failed") {
      try {
        peer.restartIce();
      } catch {
        // The call can continue with a fresh offer if needed.
      }
    }

    if ((state === "failed" || state === "disconnected") && lostTimer === null) {
      // Give the network a moment to recover before giving up on this peer.
      lostTimer = window.setTimeout(() => {
        lostTimer = null;
        if (peer.connectionState === "connected" || peer.connectionState === "closed") return;
        rt.connectionLost?.(peerId);
      }, PEER_RECOVERY_MS);
    }
  };
}

/** Returns the existing connection to `peerId` or creates and registers a new one. */
export function getOrCreatePeer(
  rt: CallRuntime,
  peerId: string,
  onTrack: (peerId: string, event: RTCTrackEvent) => void
): RTCPeerConnection {
  const existing = rt.peers.get(peerId);
  if (existing) return existing;

  const peer = new RTCPeerConnection({ iceServers: getIceServers() });
  const stream = rt.localStream;

  stream?.getTracks().forEach((track) => {
    peer.addTrack(track, stream);
  });

  // Still receive the peer's camera when ours is unavailable.
  if (rt.activeCall?.callType === "video" && !hasLiveVideo(stream)) {
    try {
      peer.addTransceiver("video", { direction: "recvonly" });
    } catch {
      // Some browsers do not allow adding transceivers before negotiation.
    }
  }

  peer.onicecandidate = (event) => {
    const callId = rt.callId;
    if (!event.candidate || !callId) return;

    socket.emit("webrtc_ice_candidate", {
      callId,
      targetUserId: peerId,
      candidate: event.candidate.toJSON(),
    });
  };

  peer.ontrack = (event) => onTrack(peerId, event);
  watchConnection(rt, peer, peerId);

  rt.peers.set(peerId, peer);
  return peer;
}

/** Closes and forgets the connection to `peerId` and its negotiation state. */
export function closePeerConnection(rt: CallRuntime, peerId: string) {
  const peer = rt.peers.get(peerId);

  if (peer) {
    peer.onicecandidate = null;
    peer.ontrack = null;
    peer.onconnectionstatechange = null;
    peer.close();
    rt.peers.delete(peerId);
  }

  rt.pendingIce.delete(peerId);
  rt.makingOffer.delete(peerId);
  rt.ignoreOffer.delete(peerId);
  rt.pendingRenegotiation.delete(peerId);
}

/** Adds a remote track to the peer's stream in the remote-streams record. */
export function addRemoteTrack(
  previous: Record<string, MediaStream>,
  peerId: string,
  event: RTCTrackEvent
): Record<string, MediaStream> {
  const nextStream = previous[peerId] ?? event.streams[0] ?? new MediaStream();

  if (!nextStream.getTracks().some((track) => track.id === event.track.id)) {
    nextStream.addTrack(event.track);
  }

  return { ...previous, [peerId]: nextStream };
}

/** Sends `track` to a peer, reusing an existing video sender or transceiver. */
export function attachLocalVideoTrack(
  peer: RTCPeerConnection,
  track: MediaStreamTrack,
  stream: MediaStream
) {
  if (peer.getSenders().some((sender) => sender.track === track)) return;

  const videoSender = peer.getSenders().find((sender) => sender.track?.kind === "video");

  if (videoSender) {
    void videoSender.replaceTrack(track).catch(() => {});
    return;
  }

  const transceiver = peer
    .getTransceivers()
    .find((item) => item.receiver.track.kind === "video" && item.sender.track === null);

  if (transceiver) {
    void transceiver.sender.replaceTrack(track).catch(() => {});
    try {
      transceiver.direction = "sendrecv";
    } catch {
      // Direction changes can fail on already-stopped transceivers.
    }
    return;
  }

  peer.addTrack(track, stream);
}
