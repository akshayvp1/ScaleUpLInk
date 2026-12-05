import type { ReactNode } from "react";
import { ArrowLeft, Phone, Video } from "lucide-react";
import { Button } from "../../ui/button";

interface ConversationHeaderProps {
  onBack: () => void;
  avatar: ReactNode;
  title: string;
  subtitle: ReactNode;
  /** Makes the avatar + title a button (e.g. open contact info). */
  onOpenInfo?: () => void;
  infoLabel?: string;
  onAudioCall: () => void;
  onVideoCall: () => void;
  audioLabel: string;
  videoLabel: string;
}

const callButton = "text-muted-foreground hover:text-foreground";

/** Top bar of a conversation: back (mobile), avatar, name, status and call buttons. */
export function ConversationHeader(props: ConversationHeaderProps) {
  const { onBack, avatar, title, subtitle, onOpenInfo, infoLabel, onAudioCall, onVideoCall, audioLabel, videoLabel } = props;

  const identity = (
    <>
      {avatar}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </div>
    </>
  );

  return (
    <div className="flex shrink-0 items-center gap-3 border-b border-border/70 bg-card px-4 py-3 shadow-sm">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back to messages"
        className="mr-1 text-muted-foreground hover:text-foreground md:hidden"
      >
        <ArrowLeft className="h-5 w-5" />
      </button>
      {onOpenInfo ? (
        <button
          type="button"
          onClick={onOpenInfo}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left transition-colors hover:bg-muted/40"
          aria-label={infoLabel}
        >
          {identity}
        </button>
      ) : (
        identity
      )}
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon" className={callButton} onClick={onAudioCall} aria-label={audioLabel}>
          <Phone className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className={callButton} onClick={onVideoCall} aria-label={videoLabel}>
          <Video className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
