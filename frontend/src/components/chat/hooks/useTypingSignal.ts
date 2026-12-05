import { useRef } from "react";

const STOP_TYPING_AFTER_MS = 1500;

/**
 * Returns a function to call on every keystroke: it emits "typing" right away and
 * "stop typing" once the user has paused for a moment.
 */
export function useTypingSignal(emitTyping: () => void, emitStopTyping: () => void) {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  return () => {
    emitTyping();
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(emitStopTyping, STOP_TYPING_AFTER_MS);
  };
}
