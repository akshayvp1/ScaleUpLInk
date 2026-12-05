import { useEffect, useRef } from "react";

import { useAppSelector } from "../../redux/hooks";
import { socket } from "../../socket/socket";
import {
  playNotificationSound,
  stopNotificationSound,
  unlockNotificationSound,
} from "../../services/notification/notificationSound";

interface SoundMessage {
  _id?: string;
  senderId?: string;
  groupId?: string;
}

export default function NotificationSoundListener() {
  const authUser = useAppSelector((state) => state.auth.user);
  const authToken =
    useAppSelector((state) => state.auth.token) || authUser?.token || "";
  const currentUserId = authUser?._id || authUser?.id || "";
  const selectedContactId = useAppSelector((state) => state.chat.selectedContact?._id);
  const selectedGroupId = useAppSelector((state) => state.group.selectedGroup?._id);
  const openRef = useRef({ contact: selectedContactId, group: selectedGroupId });
  openRef.current = { contact: selectedContactId, group: selectedGroupId };

  useEffect(() => {
    const unlock = () => unlockNotificationSound();

    window.addEventListener("pointerdown", unlock, {
      once: true,
      passive: true,
      capture: true,
    });
    window.addEventListener("touchstart", unlock, {
      once: true,
      passive: true,
      capture: true,
    });
    window.addEventListener("keydown", unlock, {
      once: true,
      capture: true,
    });

    return () => {
      window.removeEventListener("pointerdown", unlock, true);
      window.removeEventListener("touchstart", unlock, true);
      window.removeEventListener("keydown", unlock, true);
    };
  }, []);

  useEffect(() => {
    if (!authToken) return;

    // No sound for the conversation currently on screen (WhatsApp behaviour).
    const isOpen = (payload: SoundMessage) =>
      document.visibilityState === "visible" &&
      window.location.pathname.startsWith("/chat") &&
      (payload.groupId ? openRef.current.group === payload.groupId : openRef.current.contact === payload.senderId);

    const handleDirect = (payload?: SoundMessage) => {
      if (!payload?.senderId || payload.senderId === currentUserId || isOpen({ senderId: payload.senderId })) return;
      void playNotificationSound(payload._id ? `msg:${payload._id}` : undefined);
    };
    const handleGroup = (payload?: SoundMessage) => {
      if (!payload?.senderId || payload.senderId === currentUserId || isOpen(payload)) return;
      void playNotificationSound(payload._id ? `msg:${payload._id}` : undefined);
    };

    socket.on("receive_message", handleDirect);
    socket.on("receive_group_message", handleGroup);

    return () => {
      socket.off("receive_message", handleDirect);
      socket.off("receive_group_message", handleGroup);
    };
  }, [authToken, currentUserId]);

  useEffect(
    () => () => {
      stopNotificationSound();
    },
    []
  );

  return null;
}
