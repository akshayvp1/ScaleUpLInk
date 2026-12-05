import { api } from "../../../utils/axiosInterceptor";

/** STUN defaults; TURN relays (needed on mobile networks) are loaded from the backend. */
let iceServers: RTCIceServer[] = [
  {
    urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"],
  },
  {
    urls: "stun:global.stun.twilio.com:3478",
  },
];

export function getIceServers(): RTCIceServer[] {
  return iceServers;
}

/** Picks up TURN relays configured on the backend; keeps the STUN defaults on failure. */
export function loadIceServers(): void {
  api.shared
    .get<{ iceServers?: RTCIceServer[] }>("/rtc/ice-servers")
    .then(({ data }) => {
      if (Array.isArray(data.iceServers) && data.iceServers.length) {
        iceServers = data.iceServers;
      }
    })
    .catch(() => {
      // Keep the STUN defaults.
    });
}
