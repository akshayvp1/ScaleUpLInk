import { cn } from "../../../lib/utils";
import EmojiPicker from "../EmojiPicker";

const STICKERS = ["👍", "👏", "🎉", "🚀", "🔥", "💯", "🙌", "🤝", "😎", "🤩", "😍", "🥳", "💪", "🙏", "✨", "⭐"];

interface EmojiStickerPanelProps {
  kind: "emoji" | "sticker";
  onClose: () => void;
  onEmoji: (emoji: string) => void;
  onSticker: (sticker: string) => void;
}

/** Popup above the composer with the emoji picker or the sticker grid. */
export function EmojiStickerPanel({ kind, onClose, onEmoji, onSticker }: EmojiStickerPanelProps) {
  return (
    <div
      className={cn(
        "absolute bottom-full right-0 z-30 mb-2 max-w-[calc(100vw-1rem)] rounded-2xl border border-border bg-card p-3 shadow-float",
        kind === "sticker" && "w-64"
      )}
    >
      <div className="mb-2 flex items-center justify-between gap-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {kind === "emoji" ? "Emojis" : "Stickers"}
        </p>
        <button type="button" onClick={onClose} className="text-xs text-muted-foreground hover:text-foreground">
          Close
        </button>
      </div>

      {kind === "emoji" ? (
        <EmojiPicker onSelect={onEmoji} />
      ) : (
        <div className="grid max-h-48 grid-cols-4 gap-1 overflow-y-auto">
          {STICKERS.map((sticker) => (
            <button
              key={sticker}
              type="button"
              className="rounded-xl p-2 text-3xl transition-colors hover:bg-accent"
              onClick={() => onSticker(sticker)}
            >
              {sticker}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
