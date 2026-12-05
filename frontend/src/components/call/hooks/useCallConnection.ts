import { useEffect } from "react";
import { toast } from "react-hot-toast";

import { connectSocket, disconnectSocket, socket } from "../../../socket/socket";
import { primeRingtoneAudio, stopRingtone } from "../../../services/call/ringtone";
import { loadIceServers } from "../rtc/iceServers";
import type { CallCleanup } from "./useCallCleanup";
import type { CallStore } from "./useCallStore";
import type { PeerConnections } from "./usePeerConnections";

/**
 * Socket connection for the signed-in user, TURN server discovery, ringtone
 * audio priming, and what to do when a peer connection is lost for good.
 */
export function useCallConnection(
  authToken: string,
  store: CallStore,
  peers: PeerConnections,
  cleanup: CallCleanup
) {
  const { rt } = store;
  const { closePeer } = peers;
  const { cleanupCall } = cleanup;

  useEffect(() => {
    if (!authToken) {
      cleanupCall();
      disconnectSocket();
      return;
    }
    connectSocket(authToken);
  }, [authToken, cleanupCall]);

  // Pick up TURN relays configured on the backend (once per sign-in).
  const signedIn = Boolean(authToken);
  useEffect(() => {
    if (signedIn) loadIceServers();
  }, [signedIn]);

  // A peer that can't reconnect: end 1:1 calls, drop just that peer in groups.
  useEffect(() => {
    rt.connectionLost = (peerId: string) => {
      const call = rt.activeCall;
      if (!call) return;

      if (!call.isGroup) {
        toast.error("Call connection lost.");
        socket.emit("call_end", { callId: call.callId });
        cleanupCall();
        return;
      }

      closePeer(peerId);
    };
  }, [cleanupCall, closePeer, rt]);

  useEffect(() => {
    primeRingtoneAudio();

    return () => {
      stopRingtone();
    };
  }, []);
}
