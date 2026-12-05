import type { EmojiEntry } from "./emojiCategories";

interface EmojiGridProps {
  emojis: EmojiEntry[];
  onSelect: (emoji: string) => void;
}

export function EmojiGrid({ emojis, onSelect }: EmojiGridProps) {
  return (
    <div className="grid grid-cols-8 gap-1">
      {emojis.map((emoji, index) => (
        <button
          key={`${emoji.char}-${emoji.name}-${index}`}
          type="button"
          title={emoji.name}
          onClick={() => onSelect(emoji.char)}
          className="flex h-8 items-center justify-center rounded-md text-xl transition-colors hover:bg-accent"
        >
          {emoji.char}
        </button>
      ))}
    </div>
  );
}

export function EmojiSectionLabel({ children }: { children: string }) {
  return (
    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{children}</p>
  );
}
