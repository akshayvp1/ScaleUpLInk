import { useEffect, useState } from "react";

/** Seconds elapsed since `startedAt` (ms timestamp), updated every second. */
export function useElapsedSeconds(startedAt?: number): number {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!startedAt) {
      setElapsedSeconds(0);
      return;
    }

    const updateElapsed = () => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
    };

    updateElapsed();
    const interval = window.setInterval(updateElapsed, 1000);

    return () => window.clearInterval(interval);
  }, [startedAt]);

  return elapsedSeconds;
}

/** Retries playback of call media on any user gesture (autoplay may be blocked). */
export function useResumeCallPlayback(isCallActive: boolean) {
  useEffect(() => {
    if (!isCallActive) return;

    const resumePlayback = () => {
      document
        .querySelectorAll<HTMLVideoElement>('video[data-call-media="true"]')
        .forEach((video) => {
          void video.play().catch(() => {});
        });
    };

    window.addEventListener("pointerdown", resumePlayback, true);
    window.addEventListener("keydown", resumePlayback, true);

    return () => {
      window.removeEventListener("pointerdown", resumePlayback, true);
      window.removeEventListener("keydown", resumePlayback, true);
    };
  }, [isCallActive]);
}
