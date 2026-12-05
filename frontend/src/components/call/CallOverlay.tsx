import { PhoneOff, Users } from "lucide-react";

import { useCall } from "../../context/call/callContext";
import CallControls from "./overlay/CallControls";
import ParticipantTile from "./overlay/ParticipantTile";
import { formatDuration, gridClassFor } from "./overlay/callFormat";
import { useElapsedSeconds, useResumeCallPlayback } from "./overlay/useCallOverlayEffects";

export default function CallOverlay() {
  const {
    activeCall,
    localStream,
    remoteStreams,
    isMuted,
    isCameraOff,
    isSpeakerMuted,
    endCall,
    toggleMute,
    toggleCamera,
    toggleSpeaker,
  } = useCall();
  const elapsedSeconds = useElapsedSeconds(activeCall?.startedAt);

  useResumeCallPlayback(Boolean(activeCall));

  if (!activeCall) return null;

  const isGroup = activeCall.isGroup;
  const callTitle = isGroup
    ? activeCall.groupName || "Group call"
    : activeCall.callType === "video"
    ? "Video call"
    : "Audio call";

  const statusText = activeCall.startedAt
    ? formatDuration(elapsedSeconds)
    : activeCall.direction === "outgoing"
    ? "Calling..."
    : "Connecting...";

  const participants = activeCall.participants;
  const remoteCount = participants.filter((participant) => !participant.isLocal).length;

  return (
    <div className="fixed inset-0 z-[110] flex flex-col bg-slate-950/95 text-white backdrop-blur-sm">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {isGroup && <Users className="h-4 w-4 shrink-0 text-primary" />}
            <p className="truncate text-sm font-bold">{callTitle}</p>
          </div>
          <p className="text-xs text-white/60">
            {statusText}
            {isGroup && remoteCount > 0 ? ` · ${remoteCount + 1} participants` : ""}
          </p>
        </div>

        <button
          type="button"
          onClick={endCall}
          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-red-500 px-3 text-xs font-semibold text-white transition-colors hover:bg-red-600"
        >
          <PhoneOff className="h-3.5 w-3.5" />
          {isGroup ? "Leave" : "End"}
        </button>
      </div>

      <div
        className={`grid min-h-0 flex-1 gap-3 overflow-y-auto p-3 ${gridClassFor(
          participants.length
        )}`}
      >
        {participants.map((participant) => {
          const isLocal = Boolean(participant.isLocal);

          return (
            <ParticipantTile
              key={participant.userId}
              participant={participant}
              stream={isLocal ? localStream ?? undefined : remoteStreams[participant.userId]}
              callType={activeCall.callType}
              isLocal={isLocal}
              muted={isLocal ? isMuted : Boolean(participant.muted)}
              cameraOff={isLocal ? isCameraOff : Boolean(participant.cameraOff)}
              speakerMuted={isSpeakerMuted}
            />
          );
        })}
      </div>

      <CallControls
        isGroup={isGroup}
        isVideoCall={activeCall.callType === "video"}
        isMuted={isMuted}
        isCameraOff={isCameraOff}
        isSpeakerMuted={isSpeakerMuted}
        onToggleMute={toggleMute}
        onToggleCamera={toggleCamera}
        onToggleSpeaker={toggleSpeaker}
        onEnd={endCall}
      />
    </div>
  );
}
