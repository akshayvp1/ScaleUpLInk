import { useCallback } from "react";

import type { CallType } from "../../../types/call/call.types";
import type { CallStore } from "./useCallStore";
import type { PeerConnections } from "./usePeerConnections";
import { captureCallMedia, captureCameraTrack } from "../rtc/media";
import { attachLocalVideoTrack } from "../rtc/peerConnection";

export interface LocalMediaResult {
  stream: MediaStream;
  cameraUnavailable: boolean;
}

/** The local microphone/camera stream and the camera track lifecycle. */
export function useLocalMedia(store: CallStore, peers: PeerConnections) {
  const { rt, setLocalStream, setMuted, setCameraOff } = store;
  const { broadcastPeerState, renegotiateAll } = peers;

  const stopLocalStream = useCallback(() => {
    rt.localStream?.getVideoTracks().forEach((track) => {
      track.onended = null;
    });
    rt.localStream?.getTracks().forEach((track) => track.stop());
    rt.recoveringVideo = false;
    setLocalStream(null);
    setMuted(false);
    setCameraOff(false);
  }, [rt, setCameraOff, setLocalStream, setMuted]);

  const acquireLocalStream = useCallback(
    async (callType: CallType): Promise<LocalMediaResult> => {
      const { stream, hasVideo } = await captureCallMedia(callType, () =>
        rt.recoverVideo()
      );
      // Only a video call has a camera state; audio calls never report it off.
      const cameraUnavailable = callType === "video" && !hasVideo;

      setLocalStream(stream);
      setMuted(false);
      setCameraOff(cameraUnavailable);

      return { stream, cameraUnavailable };
    },
    [rt, setCameraOff, setLocalStream, setMuted]
  );

  /** Swaps in a new camera track locally and on every peer, then renegotiates. */
  const applyLocalVideoTrack = useCallback(
    (videoTrack: MediaStreamTrack) => {
      const currentStream = rt.localStream;

      if (!currentStream) {
        videoTrack.stop();
        return;
      }

      // Any previous camera track is superseded by the new one.
      currentStream.getVideoTracks().forEach((track) => {
        if (track !== videoTrack) {
          track.onended = null;
          currentStream.removeTrack(track);
          track.stop();
        }
      });

      if (!currentStream.getVideoTracks().includes(videoTrack)) {
        currentStream.addTrack(videoTrack);
      }

      videoTrack.enabled = true;

      const nextStream = new MediaStream(currentStream.getTracks());
      setLocalStream(nextStream);
      setCameraOff(false);

      rt.peers.forEach((peer) => {
        attachLocalVideoTrack(peer, videoTrack, nextStream);
      });

      renegotiateAll();
      broadcastPeerState();
    },
    [broadcastPeerState, renegotiateAll, rt, setCameraOff, setLocalStream]
  );

  /** Captures a camera track for the current video call unless it became stale. */
  const requestCameraTrack = useCallback(
    async (isStale: () => boolean) => {
      const callId = rt.callId;
      const videoTrack = await captureCameraTrack();

      if (rt.callId !== callId || rt.activeCall?.callType !== "video" || isStale()) {
        videoTrack.stop();
        return;
      }

      videoTrack.onended = () => rt.recoverVideo();
      applyLocalVideoTrack(videoTrack);
    },
    [applyLocalVideoTrack, rt]
  );

  const recoverVideoTrack = useCallback(() => {
    if (rt.activeCall?.callType !== "video" || !rt.callId) return;
    if (rt.isCameraOff || rt.recoveringVideo) return;

    rt.recoveringVideo = true;

    requestCameraTrack(() => rt.isCameraOff)
      .catch(() => {
        // Keep the audio call running if the camera cannot be recovered.
      })
      .finally(() => {
        rt.recoveringVideo = false;
      });
  }, [requestCameraTrack, rt]);

  rt.recoverVideo = recoverVideoTrack;

  return { stopLocalStream, acquireLocalStream, requestCameraTrack };
}

export type LocalMedia = ReturnType<typeof useLocalMedia>;
