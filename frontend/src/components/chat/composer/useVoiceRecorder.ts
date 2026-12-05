import { useEffect, useRef, useState } from "react";
import { toast } from "react-hot-toast";

const MAX_VOICE_SECONDS = 5 * 60;

function pickRecorderMime(): string {
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  if (typeof MediaRecorder === "undefined") return "";
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
}

/**
 * Records a voice note with MediaRecorder. `onRecorded` gets the finished file and its
 * length in whole seconds; recordings shorter than a second or discarded ones are dropped.
 * The microphone is released when the component unmounts.
 */
export function useVoiceRecorder(onRecorded: (file: File, seconds: number) => void) {
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const discardRef = useRef(false);
  const onRecordedRef = useRef(onRecorded);
  onRecordedRef.current = onRecorded;
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(() => {
      const seconds = (Date.now() - startedAtRef.current) / 1000;
      setElapsed(seconds);
      if (seconds >= MAX_VOICE_SECONDS) recorderRef.current?.stop();
    }, 250);
    return () => window.clearInterval(timer);
  }, [recording]);

  useEffect(
    () => () => {
      discardRef.current = true;
      recorderRef.current?.stream.getTracks().forEach((track) => track.stop());
      if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    },
    []
  );

  const start = async (): Promise<boolean> => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast.error("Voice messages aren't supported in this browser.");
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = pickRecorderMime();
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      discardRef.current = false;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        setRecording(false);
        const seconds = (Date.now() - startedAtRef.current) / 1000;
        if (discardRef.current || seconds < 1) return;
        const type = recorder.mimeType || mimeType || "audio/webm";
        const extension = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
        const file = new File(chunksRef.current, `Voice message ${new Date().toLocaleTimeString()}.${extension}`, { type });
        onRecordedRef.current(file, Math.round(seconds));
      };
      recorderRef.current = recorder;
      startedAtRef.current = Date.now();
      setElapsed(0);
      recorder.start(250);
      setRecording(true);
      return true;
    } catch {
      toast.error("Allow microphone access to record a voice message.");
      return false;
    }
  };

  /** Stops recording; `discard` throws the recording away instead of sending it. */
  const stop = (discard: boolean) => {
    discardRef.current = discard;
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  };

  return { recording, elapsed, start, stop };
}
