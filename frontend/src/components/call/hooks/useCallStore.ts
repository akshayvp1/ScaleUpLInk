import { useCallback, useState } from "react";

import { stopRingtone } from "../../../services/call/ringtone";
import type { CallSession, IncomingCall } from "../../../types/call/call.types";
import { createCallRuntime } from "../callRuntime";

/**
 * React state for the call UI plus the mutable runtime that socket and WebRTC
 * callbacks read. Setters here keep both in sync.
 */
export function useCallStore() {
  const [rt] = useState(createCallRuntime);
  const [activeCall, setActiveCall] = useState<CallSession | null>(null);
  const [incomingCall, setIncomingCall] = useState<IncomingCall | null>(null);
  const [localStream, setLocalStreamState] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
  const [isMuted, setIsMutedState] = useState(false);
  const [isCameraOff, setIsCameraOffState] = useState(false);
  const [isSpeakerMuted, setIsSpeakerMuted] = useState(false);

  const commitCall = useCallback(
    (call: CallSession | null) => {
      rt.activeCall = call;
      setActiveCall(call);
    },
    [rt]
  );

  const clearIncomingTimeout = useCallback(() => {
    if (rt.incomingTimeout !== null) {
      window.clearTimeout(rt.incomingTimeout);
      rt.incomingTimeout = null;
    }
  }, [rt]);

  const commitIncomingCall = useCallback(
    (call: IncomingCall | null) => {
      clearIncomingTimeout();
      if (!call) stopRingtone();

      rt.incomingCall = call;
      setIncomingCall(call);
    },
    [clearIncomingTimeout, rt]
  );

  const updateActiveCall = useCallback(
    (updater: (call: CallSession) => CallSession) => {
      setActiveCall((previous) => {
        if (!previous) return previous;

        const next = updater(previous);
        rt.activeCall = next;
        return next;
      });
    },
    [rt]
  );

  const setLocalStream = useCallback(
    (stream: MediaStream | null) => {
      rt.localStream = stream;
      setLocalStreamState(stream);
    },
    [rt]
  );

  const setMuted = useCallback(
    (muted: boolean) => {
      rt.isMuted = muted;
      setIsMutedState(muted);
    },
    [rt]
  );

  const setCameraOff = useCallback(
    (cameraOff: boolean) => {
      rt.isCameraOff = cameraOff;
      setIsCameraOffState(cameraOff);
    },
    [rt]
  );

  const clearRingTimeout = useCallback(() => {
    if (rt.ringTimeout !== null) {
      window.clearTimeout(rt.ringTimeout);
      rt.ringTimeout = null;
    }
  }, [rt]);

  /** (Re)starts the single call timer (no-answer or join confirmation). */
  const setRingTimeout = useCallback(
    (callback: () => void, ms: number) => {
      clearRingTimeout();
      rt.ringTimeout = window.setTimeout(callback, ms);
    },
    [clearRingTimeout, rt]
  );

  return {
    rt,
    state: {
      activeCall,
      incomingCall,
      localStream,
      remoteStreams,
      isMuted,
      isCameraOff,
      isSpeakerMuted,
    },
    commitCall,
    commitIncomingCall,
    clearIncomingTimeout,
    updateActiveCall,
    setLocalStream,
    setRemoteStreams,
    setMuted,
    setCameraOff,
    setIsSpeakerMuted,
    clearRingTimeout,
    setRingTimeout,
  };
}

export type CallStore = ReturnType<typeof useCallStore>;
