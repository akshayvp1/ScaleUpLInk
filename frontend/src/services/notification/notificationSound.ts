/**
 * The one notification sound for the whole app (socket messages and push
 * notifications share it), with:
 *  - autoplay unlock on the first user gesture,
 *  - a short throttle so bursts don't stack,
 *  - cross-tab de-duplication, so several open tabs play one sound.
 */
const SOUND_URL = "/notification.wav";
const MIN_PLAY_INTERVAL_MS = 700;
const CROSS_TAB_WINDOW_MS = 2500;
const CLAIM_KEY = "scaleup:notification-sound";

let notificationAudio: HTMLAudioElement | null = null;
let audioUnlocked = false;
let lastPlayedAt = 0;

function getNotificationAudio(): HTMLAudioElement | null {
  if (typeof window === "undefined" || typeof Audio === "undefined") return null;
  if (!notificationAudio) {
    notificationAudio = new Audio(SOUND_URL);
    notificationAudio.preload = "auto";
    notificationAudio.volume = 0.75;
  }
  return notificationAudio;
}

export function unlockNotificationSound() {
  if (audioUnlocked) return;
  const audio = getNotificationAudio();
  if (!audio) return;
  try {
    audio.muted = true;
    const playPromise = audio.play();
    if (!playPromise) {
      audio.muted = false;
      audioUnlocked = true;
      return;
    }
    playPromise
      .then(() => {
        audio.pause();
        audio.currentTime = 0;
        audio.muted = false;
        audioUnlocked = true;
      })
      .catch(() => {
        audio.muted = false;
      });
  } catch {
    audio.muted = false;
  }
}

/**
 * Returns true if this tab should play the sound for `key`. A visible tab
 * claims immediately; hidden tabs wait briefly so a visible tab wins.
 */
async function claimAcrossTabs(key: string): Promise<boolean> {
  if (typeof localStorage === "undefined") return true;
  if (document.visibilityState !== "visible") {
    await new Promise((resolve) => setTimeout(resolve, 150 + Math.random() * 150));
  }
  try {
    const raw = localStorage.getItem(CLAIM_KEY);
    const previous = raw ? (JSON.parse(raw) as { key: string; at: number }) : null;
    if (previous && previous.key === key && Date.now() - previous.at < CROSS_TAB_WINDOW_MS) return false;
    localStorage.setItem(CLAIM_KEY, JSON.stringify({ key, at: Date.now() }));
  } catch {
    // Storage unavailable (private mode quotas etc.): just play.
  }
  return true;
}

/**
 * Plays the notification sound. Pass a stable `key` (message id, notification
 * id) so the same event only sounds once across tabs and channels.
 */
export async function playNotificationSound(key?: string) {
  const audio = getNotificationAudio();
  if (!audio) return;

  if (key && !(await claimAcrossTabs(key))) return;

  const now = Date.now();
  if (now - lastPlayedAt < MIN_PLAY_INTERVAL_MS) return;
  lastPlayedAt = now;

  try {
    audio.pause();
    audio.currentTime = 0;
    audio.muted = false;
    void audio.play()?.catch(() => undefined);
  } catch {
    // Autoplay can stay blocked until the first gesture.
  }
}

export function stopNotificationSound() {
  if (!notificationAudio) return;
  try {
    notificationAudio.pause();
    notificationAudio.currentTime = 0;
  } catch {
    // Media already released.
  }
}
