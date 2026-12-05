import type { ReactNode } from "react";

import { useAppSelector } from "../../redux/hooks";
import { CallContext } from "../../context/call/callContext";
import { getUserIdFromToken } from "./callRuntime";
import { useCallActions } from "./hooks/useCallActions";
import { useCallCleanup } from "./hooks/useCallCleanup";
import { useCallConnection } from "./hooks/useCallConnection";
import { useCallSignaling } from "./hooks/useCallSignaling";
import { useCallStore } from "./hooks/useCallStore";
import { useLocalMedia } from "./hooks/useLocalMedia";
import { useMediaControls } from "./hooks/useMediaControls";
import { usePeerConnections } from "./hooks/usePeerConnections";
import IncomingCallModal from "./IncomingCallModal";
import CallOverlay from "./CallOverlay";

/**
 * WebRTC audio/video calls (1:1 and group). State lives in useCallStore; the
 * other hooks add peer connections, local media, user actions and socket
 * signalling on top of it.
 */
export default function CallProvider({ children }: { children: ReactNode }) {
  const authUser = useAppSelector((state) => state.auth.user);
  const authToken =
    useAppSelector((state) => state.auth.token) || authUser?.token || "";
  const currentUserId =
    authUser?._id ||
    authUser?.id ||
    getUserIdFromToken(authToken) ||
    getUserIdFromToken(authUser?.token) ||
    "";

  const store = useCallStore();
  store.rt.selfId = currentUserId;
  store.rt.selfName = authUser?.name || "You";

  const peers = usePeerConnections(store);
  const media = useLocalMedia(store, peers);
  const controls = useMediaControls(store, peers, media);
  const cleanup = useCallCleanup(store, peers, media);
  const actions = useCallActions(store, media, cleanup);

  useCallConnection(authToken, store, peers, cleanup);
  useCallSignaling(currentUserId, authToken, store, peers, cleanup);

  return (
    <CallContext.Provider value={{ ...store.state, ...actions, ...controls }}>
      {children}
      <IncomingCallModal />
      <CallOverlay />
    </CallContext.Provider>
  );
}
