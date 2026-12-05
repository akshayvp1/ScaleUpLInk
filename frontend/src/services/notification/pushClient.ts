import { initializeApp } from "firebase/app";
import { getMessaging, getToken, onMessage, type MessagePayload, type Messaging } from "firebase/messaging";

import notificationService from "./notificationService";
import { emitNotificationReceived } from "./notificationEvents";
import { playNotificationSound, unlockNotificationSound } from "./notificationSound";
import { pushToast } from "../../components/basics/NotificationToastContainer";

/**
 * Web push (Firebase Cloud Messaging).
 * Configure with the VITE_FIREBASE_* variables; without them push is skipped.
 */
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};
const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY as string | undefined;
const SW_PATH = "/firebase-messaging-sw.js";

const isConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId && VAPID_KEY);
const isSupported = () =>
  typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator && window.isSecureContext;

let messaging: Messaging | null = null;
let unsubscribeForeground: (() => void) | null = null;
let setupInFlight: Promise<void> | null = null;

function getMessagingInstance(): Messaging | null {
  if (!isConfigured || !isSupported()) return null;
  if (!messaging) messaging = getMessaging(initializeApp(firebaseConfig));
  return messaging;
}

const getData = (payload: MessagePayload) => (payload.data ?? {}) as Record<string, string>;

function handleForeground(payload: MessagePayload) {
  const data = getData(payload);
  const title = payload.notification?.title || "New notification";
  const body = payload.notification?.body || "";

  // Chat messages arrive over the socket too, which already plays the sound
  // and updates the chat; only refresh the bell for them.
  if (data.type !== "message") {
    void playNotificationSound(payload.messageId ? `push:${payload.messageId}` : undefined);
    pushToast(title, body, data);
  }
  emitNotificationReceived();
}

async function getRegistrationToken(registration: ServiceWorkerRegistration) {
  const instance = getMessagingInstance();
  if (!instance) return null;
  return getToken(instance, { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration }).catch(() => null);
}

/** Registers this browser for push and listens for foreground messages. Safe to call repeatedly. */
export function setupPushNotifications(): Promise<void> {
  if (setupInFlight) return setupInFlight;

  setupInFlight = (async () => {
    const instance = getMessagingInstance();
    if (!instance) return;

    const unlock = () => unlockNotificationSound();
    window.addEventListener("pointerdown", unlock, { once: true, passive: true });

    try {
      const permission = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
      if (permission !== "granted") return;

      const registration = await navigator.serviceWorker.register(SW_PATH);
      const token = await getRegistrationToken(registration);
      if (!token) return;

      await notificationService.registerDevice(token, "web");

      // Exactly one foreground listener per page, however often setup runs.
      if (!unsubscribeForeground) unsubscribeForeground = onMessage(instance, handleForeground);
    } catch (error) {
      console.warn("Push notification setup failed:", error);
    }
  })().finally(() => {
    setupInFlight = null;
  });

  return setupInFlight;
}

/** Call on sign-out: stops foreground handling and unregisters this device. */
export async function teardownPushNotifications() {
  unsubscribeForeground?.();
  unsubscribeForeground = null;

  if (!isConfigured || !isSupported()) return;
  try {
    const registration = await navigator.serviceWorker.getRegistration(SW_PATH);
    if (!registration) return;
    const token = await getRegistrationToken(registration);
    if (token) await notificationService.unregisterDevice(token);
  } catch (error) {
    console.warn("Push notification teardown failed:", error);
  }
}
