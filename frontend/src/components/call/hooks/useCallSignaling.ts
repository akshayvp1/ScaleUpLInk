import { useEffect } from "react";

import { socket } from "../../../socket/socket";
import { createCallSetupHandlers } from "../signaling/callSetupHandlers";
import { createCallStatusHandlers } from "../signaling/callStatusHandlers";
import type { SignalingDeps } from "../signaling/signalingDeps";
import type { CallCleanup } from "./useCallCleanup";
import type { CallStore } from "./useCallStore";
import type { PeerConnections } from "./usePeerConnections";

/** Subscribes to the call and WebRTC socket events while signed in. */
export function useCallSignaling(
  currentUserId: string,
  authToken: string,
  store: CallStore,
  peers: PeerConnections,
  cleanup: CallCleanup
) {
  const { rt, commitCall, commitIncomingCall, updateActiveCall, clearRingTimeout } =
    store;
  const { closePeer, negotiator } = peers;
  const { cleanupCall } = cleanup;

  useEffect(() => {
    if (!currentUserId || !authToken) return;

    const deps: SignalingDeps = {
      rt,
      commitCall,
      commitIncomingCall,
      updateActiveCall,
      clearRingTimeout,
      cleanupCall,
      closePeer,
      negotiator,
    };
    const handlers = Object.entries({
      ...createCallSetupHandlers(deps),
      ...createCallStatusHandlers(deps),
    });

    handlers.forEach(([event, handler]) => socket.on(event, handler));

    return () => {
      handlers.forEach(([event, handler]) => socket.off(event, handler));
    };
  }, [
    authToken,
    cleanupCall,
    clearRingTimeout,
    closePeer,
    commitCall,
    commitIncomingCall,
    currentUserId,
    negotiator,
    rt,
    updateActiveCall,
  ]);
}
