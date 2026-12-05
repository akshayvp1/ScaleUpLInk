import type { SocketContext } from "../types";

interface RelayData {
  callId: string;
  targetUserId: string;
}

/**
 * Forwards WebRTC offers, answers and ICE candidates between two
 * participants of the same call. Anything else is dropped silently.
 */
export const registerWebrtcRelay = ({ io, socket, userId, calls }: SocketContext): void => {
  const relay =
    <T extends RelayData, K extends keyof T>(event: string, field: K) =>
    (data: T) => {
      const call = calls.get(data?.callId);
      if (!call || !call.participants.has(userId) || !call.participants.has(data.targetUserId)) {
        return;
      }

      io.to(data.targetUserId).emit(event, {
        callId: call.callId,
        fromUserId: userId,
        [field]: data[field],
      });
    };

  socket.on(
    "webrtc_offer",
    relay<RelayData & { sdp: RTCSessionDescriptionInit }, "sdp">("webrtc_offer", "sdp")
  );
  socket.on(
    "webrtc_answer",
    relay<RelayData & { sdp: RTCSessionDescriptionInit }, "sdp">("webrtc_answer", "sdp")
  );
  socket.on(
    "webrtc_ice_candidate",
    relay<RelayData & { candidate: RTCIceCandidateInit }, "candidate">(
      "webrtc_ice_candidate",
      "candidate"
    )
  );
};
