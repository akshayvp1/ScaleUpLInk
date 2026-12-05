import { useCallback } from "react";
import { toast } from "react-hot-toast";

import { socket } from "../../../socket/socket";
import { startRingback, stopRingtone } from "../../../services/call/ringtone";
import type { StartCallInput } from "../../../types/call/call.types";
import {
  createCallId,
  JOIN_TIMEOUT_MS,
  RING_TIMEOUT_MS,
  type CallRuntime,
} from "../callRuntime";
import { createLocalSession } from "../callSession";
import { getMediaErrorMessage, getMediaFailureReason } from "../rtc/mediaErrors";
import type { CallCleanup } from "./useCallCleanup";
import type { CallStore } from "./useCallStore";
import type { LocalMedia } from "./useLocalMedia";

function getStartCallError(rt: CallRuntime, input: StartCallInput): string | null {
  if (!rt.selfId) return "Please sign in again to start a call.";
  if (rt.activeCall) return "You are already in a call.";
  if (rt.incomingCall) return "Answer or decline the incoming call first.";
  if (!input.groupId && !input.targetUserId) return "Choose someone to call.";
  if (!socket.connected) return "Still connecting. Please try again in a moment.";
  return null;
}

/** Start, accept, reject and end calls. */
export function useCallActions(
  store: CallStore,
  media: LocalMedia,
  cleanup: CallCleanup
) {
  const { rt, commitCall, commitIncomingCall, clearIncomingTimeout, setRingTimeout } =
    store;
  const { acquireLocalStream, stopLocalStream } = media;
  const { cleanupCall, hangUp } = cleanup;

  const startCall = useCallback(
    async (input: StartCallInput) => {
      const startError = getStartCallError(rt, input);
      if (startError) {
        toast.error(startError);
        return;
      }

      try {
        const result = await acquireLocalStream(input.callType);
        if (result.cameraUnavailable) {
          toast("Camera is unavailable. Continuing with audio only.");
        }
      } catch (error) {
        toast.error(getMediaErrorMessage(error, input.callType));
        stopLocalStream();
        return;
      }

      const callId = createCallId();
      rt.callId = callId;
      commitCall(
        createLocalSession(rt, {
          callId,
          callType: input.callType,
          isGroup: Boolean(input.groupId),
          groupId: input.groupId,
          groupName: input.groupName,
          direction: "outgoing",
          status: "ringing",
        })
      );
      startRingback();

      socket.emit("call_start", {
        callId,
        callType: input.callType,
        targetUserId: input.groupId ? undefined : input.targetUserId,
        groupId: input.groupId,
      });

      setRingTimeout(() => {
        const call = rt.activeCall;
        if (!call || call.startedAt || call.participants.length > 1) return;

        toast.error(call.isGroup ? "No one answered the group call." : "No answer.");
        hangUp();
      }, RING_TIMEOUT_MS);
    },
    [acquireLocalStream, commitCall, hangUp, rt, setRingTimeout, stopLocalStream]
  );

  const rejectCall = useCallback(() => {
    const incoming = rt.incomingCall;
    if (!incoming) return;

    socket.emit("call_reject", { callId: incoming.callId });
    commitIncomingCall(null);
  }, [commitIncomingCall, rt]);

  const acceptCall = useCallback(async () => {
    const incoming = rt.incomingCall;
    if (!incoming) return;

    if (rt.activeCall) {
      toast.error("You are already in a call.");
      return;
    }

    // Stop ringing and the missed-call timer while the user grants permissions.
    stopRingtone();
    clearIncomingTimeout();

    try {
      const result = await acquireLocalStream(incoming.callType);

      if (rt.incomingCall?.callId !== incoming.callId) {
        stopLocalStream();
        return;
      }

      if (result.cameraUnavailable) {
        toast("Camera is unavailable. You joined with audio only.");
      }
    } catch (error) {
      if (rt.incomingCall?.callId !== incoming.callId) {
        stopLocalStream();
        return;
      }

      // A device/permission failure is not a rejection. Tell the caller what
      // actually happened so they do not see "declined by the other person".
      socket.emit("call_media_failed", {
        callId: incoming.callId,
        reason: getMediaFailureReason(error),
      });
      commitIncomingCall(null);
      toast.error(getMediaErrorMessage(error, incoming.callType));
      stopLocalStream();
      return;
    }

    rt.callId = incoming.callId;
    commitCall(
      createLocalSession(rt, {
        callId: incoming.callId,
        callType: incoming.callType,
        isGroup: incoming.isGroup,
        groupId: incoming.groupId,
        groupName: incoming.groupName,
        direction: "incoming",
        status: "connecting",
      })
    );
    commitIncomingCall(null);
    socket.emit("call_accept", { callId: incoming.callId });

    // If the call ended or was answered on another device, the server stays
    // silent; don't leave the microphone/camera open on a dead call.
    setRingTimeout(() => {
      const call = rt.activeCall;
      if (call?.callId === incoming.callId && call.status === "connecting") {
        toast.error("Couldn't join the call. It may have already ended.");
        cleanupCall();
      }
    }, JOIN_TIMEOUT_MS);
  }, [
    acquireLocalStream,
    cleanupCall,
    clearIncomingTimeout,
    commitCall,
    commitIncomingCall,
    rt,
    setRingTimeout,
    stopLocalStream,
  ]);

  const endCall = useCallback(() => {
    if (!rt.activeCall) {
      rejectCall();
      return;
    }

    hangUp();
  }, [hangUp, rejectCall, rt]);

  return { startCall, acceptCall, rejectCall, endCall };
}
