import { useCallback } from "react";

import { socket } from "../../../socket/socket";
import { stopRingback, stopRingtone } from "../../../services/call/ringtone";
import type { CallStore } from "./useCallStore";
import type { LocalMedia } from "./useLocalMedia";
import type { PeerConnections } from "./usePeerConnections";

/** Tearing a call down locally, and ending/leaving it on the server. */
export function useCallCleanup(
  store: CallStore,
  peers: PeerConnections,
  media: LocalMedia
) {
  const {
    rt,
    clearRingTimeout,
    commitCall,
    commitIncomingCall,
    setRemoteStreams,
    setIsSpeakerMuted,
  } = store;
  const { closeAllPeers } = peers;
  const { stopLocalStream } = media;

  const cleanupCall = useCallback(() => {
    stopRingtone();
    stopRingback();
    clearRingTimeout();
    closeAllPeers();
    rt.cameraRequest = false;
    stopLocalStream();
    rt.callId = null;
    commitCall(null);
    commitIncomingCall(null);
    setRemoteStreams({});
    setIsSpeakerMuted(false);
  }, [
    clearRingTimeout,
    closeAllPeers,
    commitCall,
    commitIncomingCall,
    rt,
    setIsSpeakerMuted,
    setRemoteStreams,
    stopLocalStream,
  ]);

  /** Ends a 1:1 call or leaves a group call, then cleans up locally. */
  const hangUp = useCallback(() => {
    const call = rt.activeCall;
    if (!call) return;

    socket.emit(call.isGroup ? "call_leave" : "call_end", { callId: call.callId });
    cleanupCall();
  }, [cleanupCall, rt]);

  return { cleanupCall, hangUp };
}

export type CallCleanup = ReturnType<typeof useCallCleanup>;
