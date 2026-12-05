import { useCallback } from "react";
import { toast } from "react-hot-toast";

import type { CallStore } from "./useCallStore";
import type { LocalMedia } from "./useLocalMedia";
import type { PeerConnections } from "./usePeerConnections";
import { getMediaErrorMessage } from "../rtc/mediaErrors";

/** Microphone, camera and speaker toggles for the active call. */
export function useMediaControls(
  store: CallStore,
  peers: PeerConnections,
  media: LocalMedia
) {
  const { rt, setMuted, setCameraOff, setIsSpeakerMuted } = store;
  const { broadcastPeerState } = peers;
  const { requestCameraTrack } = media;

  const toggleMute = useCallback(() => {
    const stream = rt.localStream;
    if (!stream) return;

    const nextMuted = !rt.isMuted;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = !nextMuted;
    });

    setMuted(nextMuted);
    broadcastPeerState();
  }, [broadcastPeerState, rt, setMuted]);

  const toggleCamera = useCallback(() => {
    const stream = rt.localStream;
    if (!stream || rt.activeCall?.callType !== "video") return;

    const liveVideoTracks = stream
      .getVideoTracks()
      .filter((track) => track.readyState !== "ended");

    if (liveVideoTracks.length > 0) {
      const nextCameraOff = !rt.isCameraOff;

      liveVideoTracks.forEach((track) => {
        track.enabled = !nextCameraOff;
      });

      setCameraOff(nextCameraOff);
      broadcastPeerState();
      return;
    }

    // No live camera track (audio-only start or the camera was lost): capture one.
    if (rt.cameraRequest) return;

    rt.cameraRequest = true;

    requestCameraTrack(() => false)
      .catch((error) => {
        toast.error(getMediaErrorMessage(error, "video"));
      })
      .finally(() => {
        rt.cameraRequest = false;
      });
  }, [broadcastPeerState, requestCameraTrack, rt, setCameraOff]);

  const toggleSpeaker = useCallback(() => {
    setIsSpeakerMuted((previous) => !previous);
  }, [setIsSpeakerMuted]);

  return { toggleMute, toggleCamera, toggleSpeaker };
}
