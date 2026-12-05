import { useCallback, useMemo } from "react";

import { socket } from "../../../socket/socket";
import type { CallStore } from "./useCallStore";
import { createNegotiator } from "../rtc/negotiation";
import {
  addRemoteTrack,
  closePeerConnection,
  getOrCreatePeer,
} from "../rtc/peerConnection";

/** Peer connections, WebRTC negotiation and local state broadcast for a call. */
export function usePeerConnections(store: CallStore) {
  const { rt, setRemoteStreams } = store;

  const closePeer = useCallback(
    (peerId: string) => {
      closePeerConnection(rt, peerId);
      setRemoteStreams((previous) => {
        if (!(peerId in previous)) return previous;

        const next = { ...previous };
        delete next[peerId];
        return next;
      });
    },
    [rt, setRemoteStreams]
  );

  const closeAllPeers = useCallback(() => {
    [...rt.peers.keys()].forEach((peerId) => closePeer(peerId));
    rt.peers.clear();
    rt.pendingIce.clear();
    rt.makingOffer.clear();
    rt.ignoreOffer.clear();
    rt.pendingRenegotiation.clear();
  }, [closePeer, rt]);

  const negotiator = useMemo(
    () =>
      createNegotiator(rt, (peerId) =>
        getOrCreatePeer(rt, peerId, (id, event) => {
          setRemoteStreams((previous) => addRemoteTrack(previous, id, event));
        })
      ),
    [rt, setRemoteStreams]
  );

  /** Renegotiates with every connected peer (e.g. after the camera track changed). */
  const renegotiateAll = useCallback(() => {
    [...rt.peers.keys()].forEach((peerId) => {
      void negotiator.makeOffer(peerId);
    });
  }, [negotiator, rt]);

  const broadcastPeerState = useCallback(() => {
    const callId = rt.callId;
    if (!callId) return;

    socket.emit("call_peer_state", {
      callId,
      muted: rt.isMuted,
      cameraOff: rt.isCameraOff,
    });
  }, [rt]);

  return {
    negotiator,
    closePeer,
    closeAllPeers,
    renegotiateAll,
    broadcastPeerState,
  };
}

export type PeerConnections = ReturnType<typeof usePeerConnections>;
