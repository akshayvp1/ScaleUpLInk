import type { CallType } from "../../../types/call/call.types";
import type { CallFailedPayload, MediaFailureReason } from "../callPayloads";

function getErrorName(error: unknown): string {
  if (error && typeof error === "object" && "name" in error) {
    return String((error as { name?: unknown }).name ?? "");
  }

  return "";
}

export function createMediaError(name: string, message: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

export function getMediaFailureReason(error: unknown): MediaFailureReason {
  switch (getErrorName(error)) {
    case "NotAllowedError":
    case "PermissionDeniedError":
    case "SecurityError":
      return "permission_denied";
    case "NotFoundError":
    case "DevicesNotFoundError":
      return "device_unavailable";
    case "NotReadableError":
    case "TrackStartError":
      return "device_busy";
    case "NotSupportedError":
    case "OverconstrainedError":
    case "ConstraintNotSatisfiedError":
      return "unsupported";
    default:
      return "unknown";
  }
}

export function getMediaErrorMessage(error: unknown, callType: CallType): string {
  const device = callType === "video" ? "microphone and camera" : "microphone";

  switch (getMediaFailureReason(error)) {
    case "permission_denied":
      return `${device.charAt(0).toUpperCase()}${device.slice(
        1
      )} permission was denied. Allow access in your browser settings and try again.`;
    case "device_unavailable":
      return `No ${device} was found on this device.`;
    case "device_busy":
      return `Your ${device} is being used by another application. Close it and try again.`;
    case "unsupported":
      return "Audio and video calls are not supported in this browser.";
    default:
      return `Unable to access your ${device}. Check your device and browser permissions.`;
  }
}

export function getPeerMediaFailureMessage(payload: CallFailedPayload): string {
  const name = payload.name || "The other person";
  const device =
    payload.callType === "video" ? "microphone or camera" : "microphone";

  switch (payload.reason) {
    case "permission_denied":
      return `${name} did not allow ${device} access, so the call could not start.`;
    case "device_unavailable":
      return `${name} has no available ${device}, so the call could not start.`;
    case "device_busy":
      return `${name}'s ${device} is being used by another application.`;
    case "unsupported":
      return `${name}'s browser does not support audio and video calls.`;
    default:
      return `${name} could not access their ${device}, so the call could not start.`;
  }
}
