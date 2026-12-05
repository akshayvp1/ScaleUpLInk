import { useState } from "react";
import { Mic, Plus, Send } from "lucide-react";

import { Button } from "../../components/ui/button";
import SharePostModal from "./SharePostModal";
import type { SharedPostPayload } from "../../types/chat/types";
import { cn } from "../../lib/utils";
import { AttachMenu } from "./composer/AttachMenu";
import type { ChatAttachmentPayload, ComposerPanel } from "./composer/composerTypes";
import { EmojiStickerPanel } from "./composer/EmojiStickerPanel";
import { MessageInput } from "./composer/MessageInput";
import { RecordingBar } from "./composer/RecordingBar";
import { SmartReplyChips } from "./composer/SmartReplyChips";
import { UploadProgressList } from "./composer/UploadProgressList";
import { useAttachmentUploads } from "./composer/useAttachmentUploads";
import { useVoiceRecorder } from "./composer/useVoiceRecorder";

export type { ChatAttachmentPayload } from "./composer/composerTypes";

interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onSendSticker: (sticker: string) => void;
  onSendAttachment: (payload: ChatAttachmentPayload) => void;
  onSendPost?: (post: SharedPostPayload) => void;
  /** Quick replies (e.g. AI suggestions) shown above the input. */
  suggestions?: string[];
  onPickSuggestion?: (text: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

const roundButton = "size-11 shrink-0 rounded-full p-0";

/** WhatsApp-style composer: attachments (photos, videos, documents, audio), voice notes, emoji and stickers. */
export default function ChatComposer({
  value,
  onChange,
  onSend,
  onSendSticker,
  onSendAttachment,
  onSendPost,
  suggestions,
  onPickSuggestion,
  placeholder = "Message",
  disabled = false,
}: ChatComposerProps) {
  const [panel, setPanel] = useState<ComposerPanel>(null);
  const [showSharePost, setShowSharePost] = useState(false);
  const { uploads, upload, uploadFiles } = useAttachmentUploads(onSendAttachment);
  const voice = useVoiceRecorder((file, seconds) => void upload(file, seconds));

  const canSend = Boolean(value.trim());
  const togglePanel = (next: Exclude<ComposerPanel, null>) => setPanel(panel === next ? null : next);

  const startRecording = async () => {
    if (await voice.start()) setPanel(null);
  };

  return (
    <div className="shrink-0 border-t border-border/70 bg-card px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 sm:px-4">
      <UploadProgressList uploads={uploads} />
      {!voice.recording && <SmartReplyChips suggestions={suggestions} onPick={onPickSuggestion} />}

      <div className="relative flex items-end gap-1.5">
        {voice.recording ? (
          <RecordingBar elapsed={voice.elapsed} onDiscard={() => voice.stop(true)} />
        ) : (
          <>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={cn("size-11 shrink-0 rounded-full text-muted-foreground transition-transform", panel === "attach" && "rotate-45 text-foreground")}
              onClick={() => togglePanel("attach")}
              disabled={disabled}
              aria-label="Attach"
              aria-expanded={panel === "attach"}
            >
              <Plus className="size-5" />
            </Button>
            <MessageInput
              value={value}
              placeholder={placeholder}
              disabled={disabled}
              onChange={onChange}
              onSubmit={() => canSend && onSend()}
              onToggleEmoji={() => togglePanel("emoji")}
              onToggleSticker={() => togglePanel("sticker")}
            />
          </>
        )}

        {canSend && !voice.recording ? (
          <Button type="button" onClick={onSend} disabled={disabled} className={roundButton} aria-label="Send message">
            <Send className="size-5" />
          </Button>
        ) : voice.recording ? (
          <Button type="button" onClick={() => voice.stop(false)} className={roundButton} aria-label="Send voice message">
            <Send className="size-5" />
          </Button>
        ) : (
          <Button type="button" onClick={() => void startRecording()} disabled={disabled} className={roundButton} aria-label="Record voice message">
            <Mic className="size-5" />
          </Button>
        )}

        <AttachMenu
          open={panel === "attach"}
          onFiles={(files) => {
            setPanel(null);
            uploadFiles(files);
          }}
          onSharePost={
            onSendPost
              ? () => {
                  setPanel(null);
                  setShowSharePost(true);
                }
              : undefined
          }
        />

        {(panel === "emoji" || panel === "sticker") && (
          <EmojiStickerPanel
            kind={panel}
            onClose={() => setPanel(null)}
            onEmoji={(emoji) => onChange(`${value}${emoji}`)}
            onSticker={(sticker) => {
              onSendSticker(sticker);
              setPanel(null);
            }}
          />
        )}
      </div>

      {showSharePost && onSendPost && (
        <SharePostModal
          onClose={() => setShowSharePost(false)}
          onSelect={(post) => {
            onSendPost(post);
            setShowSharePost(false);
          }}
        />
      )}
    </div>
  );
}
