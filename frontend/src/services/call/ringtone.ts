import { primeAudioContext } from "./audio/audioContext";
import { createToneLoop } from "./audio/toneLoop";

// Incoming ringtone: a short, musical chime (E5, G5, B5, G5) every 2.2 s.
const ringtoneLoop = createToneLoop({
  cycleSeconds: 2.2,
  volume: 0.14,
  notes: [
    { frequency: 659.25, offset: 0, duration: 0.18 },
    { frequency: 783.99, offset: 0.2, duration: 0.18 },
    { frequency: 987.77, offset: 0.4, duration: 0.3 },
    { frequency: 783.99, offset: 0.76, duration: 0.2 },
  ],
});

// Ringback (what the caller hears while the other side is ringing):
// classic two-tone 440 Hz + 480 Hz, 1 s on, 2 s off.
const ringbackLoop = createToneLoop({
  cycleSeconds: 3,
  volume: 0.05,
  notes: [
    { frequency: 440, offset: 0, duration: 1 },
    { frequency: 480, offset: 0, duration: 1 },
  ],
});

export function primeRingtoneAudio() {
  primeAudioContext();
}

export function startRingtone() {
  ringtoneLoop.start();
}

export function stopRingtone() {
  ringtoneLoop.stop();
}

export function startRingback() {
  ringbackLoop.start();
}

export function stopRingback() {
  ringbackLoop.stop();
}
