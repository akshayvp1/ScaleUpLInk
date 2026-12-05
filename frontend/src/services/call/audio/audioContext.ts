type AudioContextConstructor = new () => AudioContext;

let audioContext: AudioContext | null = null;
let audioPrimed = false;

function getAudioContextConstructor(): AudioContextConstructor | null {
  if (typeof window === "undefined") return null;

  const legacyWindow = window as Window & {
    webkitAudioContext?: AudioContextConstructor;
  };

  return window.AudioContext ?? legacyWindow.webkitAudioContext ?? null;
}

/** Shared, lazily created AudioContext (recreated if it was closed). */
export function getAudioContext(): AudioContext | null {
  if (audioContext && audioContext.state !== "closed") {
    return audioContext;
  }

  const AudioContextClass = getAudioContextConstructor();
  if (!AudioContextClass) return null;

  try {
    audioContext = new AudioContextClass();
  } catch {
    audioContext = null;
  }

  return audioContext;
}

export function resumeAudioContext(context: AudioContext) {
  try {
    const result = context.resume();

    if (result && typeof result.catch === "function") {
      void result.catch(() => {});
    }
  } catch {
    // Some browsers throw if the context has already been closed.
  }
}

/**
 * Browsers only allow audio after a user gesture. Resume the context on every
 * gesture (not "once": mobile browsers suspend audio again after the tab is
 * backgrounded).
 */
export function primeAudioContext() {
  if (audioPrimed || typeof window === "undefined") return;

  audioPrimed = true;

  const resume = () => {
    const context = getAudioContext();
    if (context) resumeAudioContext(context);
  };

  const options: AddEventListenerOptions = { passive: true, capture: true };

  window.addEventListener("pointerdown", resume, options);
  window.addEventListener("touchstart", resume, options);
  window.addEventListener("keydown", resume, { capture: true });
  window.addEventListener("focus", resume);
  document.addEventListener("visibilitychange", resume);
}
