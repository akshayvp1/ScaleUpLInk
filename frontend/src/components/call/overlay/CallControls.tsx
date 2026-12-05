import type { ReactNode } from "react";
import { Mic, MicOff, PhoneOff, Video, VideoOff, Volume2, VolumeX } from "lucide-react";

interface ToggleButtonProps {
  active: boolean;
  onClick: () => void;
  label: string;
  title: string;
  disabled?: boolean;
  children: ReactNode;
}

/** Round control button; red while its "off" state is active. */
function ToggleButton({ active, onClick, label, title, disabled, children }: ToggleButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex h-12 w-12 items-center justify-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        active
          ? "bg-red-500 text-white hover:bg-red-600"
          : "bg-white/10 text-white hover:bg-white/20"
      }`}
      aria-label={label}
      aria-pressed={active}
      title={title}
    >
      {children}
    </button>
  );
}

interface CallControlsProps {
  isGroup: boolean;
  isVideoCall: boolean;
  isMuted: boolean;
  isCameraOff: boolean;
  isSpeakerMuted: boolean;
  onToggleMute: () => void;
  onToggleCamera: () => void;
  onToggleSpeaker: () => void;
  onEnd: () => void;
}

export default function CallControls({
  isGroup,
  isVideoCall,
  isMuted,
  isCameraOff,
  isSpeakerMuted,
  onToggleMute,
  onToggleCamera,
  onToggleSpeaker,
  onEnd,
}: CallControlsProps) {
  const cameraTitle = !isVideoCall
    ? "Camera is unavailable in audio calls"
    : isCameraOff
    ? "Camera on"
    : "Camera off";

  return (
    <div className="flex shrink-0 items-center justify-center gap-2 border-t border-white/10 px-4 py-4 sm:gap-3">
      <ToggleButton
        active={isMuted}
        onClick={onToggleMute}
        label={isMuted ? "Unmute microphone" : "Mute microphone"}
        title={isMuted ? "Unmute" : "Mute"}
      >
        {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
      </ToggleButton>

      <ToggleButton
        active={isCameraOff}
        onClick={onToggleCamera}
        disabled={!isVideoCall}
        label={isCameraOff ? "Turn camera on" : "Turn camera off"}
        title={cameraTitle}
      >
        {isCameraOff ? <VideoOff className="h-5 w-5" /> : <Video className="h-5 w-5" />}
      </ToggleButton>

      <ToggleButton
        active={isSpeakerMuted}
        onClick={onToggleSpeaker}
        label={isSpeakerMuted ? "Turn speaker on" : "Turn speaker off"}
        title={isSpeakerMuted ? "Speaker on" : "Speaker off"}
      >
        {isSpeakerMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
      </ToggleButton>

      <button
        type="button"
        onClick={onEnd}
        className="flex h-12 w-14 items-center justify-center rounded-full bg-red-500 text-white transition-colors hover:bg-red-600"
        aria-label={isGroup ? "Leave call" : "End call"}
        title={isGroup ? "Leave call" : "End call"}
      >
        <PhoneOff className="h-5 w-5" />
      </button>
    </div>
  );
}
