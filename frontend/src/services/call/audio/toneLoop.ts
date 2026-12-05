import { getAudioContext, resumeAudioContext } from "./audioContext";

export interface ToneNote {
  frequency: number;
  /** Seconds from the start of the cycle. */
  offset: number;
  /** Seconds. */
  duration: number;
}

export interface ToneLoopOptions {
  /** Length of one cycle (tones + silence) in seconds. */
  cycleSeconds: number;
  notes: ToneNote[];
  volume: number;
}

export interface ToneLoop {
  start: () => void;
  stop: () => void;
}

/** Delay before the first cycle so its first note isn't clipped. */
const START_LEAD_S = 0.03;
/** Each cycle is queued this long before it is due, so a late (throttled)
 * timer still lands before the cycle starts. */
const QUEUE_EARLY_S = 1;
const MIN_TIMER_S = 0.05;

/**
 * A gapless repeating tone pattern. Each cycle is placed exactly one cycle
 * after the previous one on the AudioContext clock (sample accurate) and
 * queued ahead of time, instead of being started "now" by a drifting
 * setInterval. While the context is suspended its clock stops, so cycles are
 * not stacked on top of each other. Everything plays through one master gain
 * so stop() silences the loop instantly, including notes queued ahead.
 */
export function createToneLoop({
  cycleSeconds,
  notes,
  volume,
}: ToneLoopOptions): ToneLoop {
  let timer: number | null = null;
  let context: AudioContext | null = null;
  let master: GainNode | null = null;
  let nextCycleAt = 0;
  const oscillators = new Set<OscillatorNode>();

  function scheduleTone(audio: AudioContext, output: GainNode, note: ToneNote, startsAt: number) {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const endsAt = startsAt + note.duration;

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(note.frequency, startsAt);

    // Soft attack and release keep the tone from sounding harsh on phone
    // speakers while still being loud enough to notice.
    gain.gain.setValueAtTime(0.0001, startsAt);
    gain.gain.exponentialRampToValueAtTime(volume, startsAt + 0.03);
    gain.gain.setValueAtTime(volume, endsAt - 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, endsAt);

    oscillator.connect(gain);
    gain.connect(output);
    oscillators.add(oscillator);

    oscillator.onended = () => {
      oscillators.delete(oscillator);
      try {
        oscillator.disconnect();
        gain.disconnect();
      } catch {
        // The browser may have already detached the nodes.
      }
    };

    oscillator.start(startsAt);
    oscillator.stop(endsAt + 0.02);
  }

  function queueNextCycle() {
    timer = null;
    const audio = context;
    const output = master;
    if (!audio || !output) return;

    resumeAudioContext(audio);
    const now = audio.currentTime;

    // The timer fell behind the audio clock: restart the rhythm from now
    // instead of starting a cycle in the past.
    if (nextCycleAt < now + START_LEAD_S) nextCycleAt = now + START_LEAD_S;

    // At most two cycles are ever queued, so a suspended context (frozen
    // clock) never builds a backlog that plays all at once when it resumes.
    if (nextCycleAt - now <= cycleSeconds * 2) {
      const cycleStart = nextCycleAt;
      notes.forEach((note) => scheduleTone(audio, output, note, cycleStart + note.offset));
      nextCycleAt += cycleSeconds;
    }

    const waitS = nextCycleAt - QUEUE_EARLY_S - audio.currentTime;
    const delayS = Math.min(cycleSeconds, Math.max(MIN_TIMER_S, waitS));
    timer = window.setTimeout(queueNextCycle, delayS * 1000);
  }

  function start() {
    if (master) return;

    const audio = getAudioContext();
    if (!audio) return;

    context = audio;
    master = audio.createGain();
    master.connect(audio.destination);
    nextCycleAt = audio.currentTime + START_LEAD_S;

    queueNextCycle();
  }

  function stop() {
    if (timer !== null) {
      window.clearTimeout(timer);
      timer = null;
    }

    // Detaching the master gain silences everything at once, including
    // notes that were queued for later.
    try {
      master?.disconnect();
    } catch {
      // Already detached.
    }

    oscillators.forEach((oscillator) => {
      oscillator.onended = null;
      try {
        oscillator.stop();
      } catch {
        // Already finished.
      }
      try {
        oscillator.disconnect();
      } catch {
        // Already detached.
      }
    });

    oscillators.clear();
    master = null;
    context = null;
  }

  return { start, stop };
}
