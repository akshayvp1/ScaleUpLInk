import type { CallType } from "../../../types/call/call.types";
import { createMediaError, getMediaFailureReason } from "./mediaErrors";

const AUDIO_CONSTRAINTS: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
};

const VIDEO_CONSTRAINTS: MediaTrackConstraints = {
  width: { ideal: 1280 },
  height: { ideal: 720 },
  facingMode: "user",
};

function getUserMediaOrThrow(): MediaDevices["getUserMedia"] {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw createMediaError(
      "NotSupportedError",
      "Audio and video calls are not supported in this browser."
    );
  }

  return (constraints) => navigator.mediaDevices.getUserMedia(constraints);
}

export function hasLiveVideo(stream: MediaStream | null | undefined): boolean {
  return Boolean(
    stream?.getVideoTracks().some((track) => track.readyState !== "ended")
  );
}

async function captureVideoCallStream(
  getUserMedia: MediaDevices["getUserMedia"]
): Promise<MediaStream> {
  try {
    return await getUserMedia({ audio: AUDIO_CONSTRAINTS, video: VIDEO_CONSTRAINTS });
  } catch (error) {
    // Some cameras (especially external/mobile ones) reject the preferred
    // resolution or facing mode even though they are available. Retry once
    // with relaxed constraints. Permission and missing-device failures cannot
    // be fixed that way, so fall straight back to audio for those.
    const reason = getMediaFailureReason(error);
    const canRetryVideo =
      reason === "unsupported" || reason === "device_busy" || reason === "unknown";

    if (canRetryVideo) {
      try {
        return await getUserMedia({ audio: AUDIO_CONSTRAINTS, video: true });
      } catch {
        // Fall through to audio only.
      }
    }

    return getUserMedia({ audio: AUDIO_CONSTRAINTS, video: false });
  }
}

/**
 * Captures the microphone (and camera for video calls, falling back to audio
 * only). Every captured track starts enabled; `onVideoEnded` runs when the OS
 * ends a camera track (device unplugged, another app took it, sleep/wake).
 */
export async function captureCallMedia(
  callType: CallType,
  onVideoEnded: () => void
): Promise<{ stream: MediaStream; hasVideo: boolean }> {
  const getUserMedia = getUserMediaOrThrow();
  const stream =
    callType === "video"
      ? await captureVideoCallStream(getUserMedia)
      : await getUserMedia({ audio: AUDIO_CONSTRAINTS, video: false });

  if (stream.getAudioTracks().length === 0) {
    stream.getTracks().forEach((track) => track.stop());
    throw createMediaError("NotFoundError", "No microphone was found on this device.");
  }

  const hasVideo = hasLiveVideo(stream);

  stream.getAudioTracks().forEach((track) => {
    track.enabled = true;
  });
  stream.getVideoTracks().forEach((track) => {
    track.enabled = true;
    track.onended = onVideoEnded;
  });

  return { stream, hasVideo };
}

/** Captures a single camera track (used to turn the camera on or recover it). */
export async function captureCameraTrack(): Promise<MediaStreamTrack> {
  const getUserMedia = getUserMediaOrThrow();
  const cameraStream = await getUserMedia({ video: VIDEO_CONSTRAINTS });
  const track = cameraStream.getVideoTracks()[0];

  if (!track) {
    cameraStream.getTracks().forEach((streamTrack) => streamTrack.stop());
    throw createMediaError("NotFoundError", "No camera was found on this device.");
  }

  return track;
}
