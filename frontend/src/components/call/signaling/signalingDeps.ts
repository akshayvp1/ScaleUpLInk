import type { CallSession, IncomingCall } from "../../../types/call/call.types";
import type { CallRuntime } from "../callRuntime";
import type { Negotiator } from "../rtc/negotiation";

/** What the socket call-event handlers need from the provider. */
export interface SignalingDeps {
  rt: CallRuntime;
  commitCall: (call: CallSession | null) => void;
  commitIncomingCall: (call: IncomingCall | null) => void;
  updateActiveCall: (updater: (call: CallSession) => CallSession) => void;
  clearRingTimeout: () => void;
  cleanupCall: () => void;
  closePeer: (peerId: string) => void;
  negotiator: Negotiator;
}
