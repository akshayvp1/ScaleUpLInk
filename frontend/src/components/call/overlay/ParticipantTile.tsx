import { useEffect, useRef } from "react";
import { MicOff } from "lucide-react";

import type { CallParticipant, CallType } from "../../../types/call/call.types";
import { initials } from "./callFormat";

interface ParticipantTileProps {
  participant: CallParticipant;
  stream?: MediaStream;
  callType: CallType;
  isLocal: boolean;
  muted: boolean;
  cameraOff: boolean;
  speakerMuted: boolean;
}

export default function ParticipantTile({
  participant,
  stream,
  callType,
  isLocal,
  muted,
  cameraOff,
  speakerMuted,
}: ParticipantTileProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hasVideoTrack = Boolean(
    stream
      ?.getVideoTracks()
      .some((track) => track.readyState !== "ended" && track.enabled !== false)
  );
  const showVideo = callType === "video" && !cameraOff && hasVideoTrack;

  useEffect(() => {
    const video = videoRef.current;

    if (!video || !stream) return;

    if (video.srcObject !== stream) {
      video.srcObject = stream;
    }

    const tryPlay = () => {
      void video.play().catch(() => {
        // Autoplay can be blocked until the user interacts with the page.
      });
    };

    tryPlay();
    video.addEventListener("loadedmetadata", tryPlay);

    return () => {
      video.removeEventListener("loadedmetadata", tryPlay);

      if (video.srcObject === stream) {
        video.srcObject = null;
      }
    };
  }, [stream]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || speakerMuted) return;

    void video.play().catch(() => {});
  }, [speakerMuted]);

  return (
    <div className="relative flex min-h-[160px] items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-slate-900">
      {stream && (
        <video
          ref={videoRef}
          data-call-media="true"
          autoPlay
          playsInline
          muted={isLocal || speakerMuted}
          className={
            showVideo
              ? `h-full w-full object-cover ${isLocal ? "-scale-x-100" : ""}`
              : "hidden"
          }
        />
      )}

      {!showVideo && (
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary text-2xl font-bold text-white">
          {initials(participant.name)}
        </div>
      )}

      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/70 to-transparent px-3 pb-2 pt-8">
        <span className="min-w-0 truncate text-xs font-medium text-white">
          {participant.name || "Participant"}
          {isLocal ? " (You)" : ""}
        </span>
        {muted && (
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-500 text-white">
            <MicOff className="h-3 w-3" />
          </span>
        )}
      </div>
    </div>
  );
}
