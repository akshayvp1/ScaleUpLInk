import { useEffect, useRef } from "react";
import { Smile, Sticker } from "lucide-react";

interface MessageInputProps {
  value: string;
  placeholder: string;
  disabled: boolean;
  onChange: (value: string) => void;
  /** Enter without Shift (and not while composing with an IME). */
  onSubmit: () => void;
  onToggleEmoji: () => void;
  onToggleSticker: () => void;
}

const iconButton = "mb-1.5 rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-background hover:text-foreground";

/** Auto-growing textarea with emoji and sticker buttons. */
export function MessageInput({ value, placeholder, disabled, onChange, onSubmit, onToggleEmoji, onToggleSticker }: MessageInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [value]);

  return (
    <div className="flex min-h-11 flex-1 items-end rounded-3xl bg-muted pr-1">
      <textarea
        ref={textareaRef}
        rows={1}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            onSubmit();
          }
        }}
        className="max-h-[140px] min-w-0 flex-1 resize-none bg-transparent px-4 py-3 text-base leading-5 outline-none placeholder:text-muted-foreground sm:text-sm"
        disabled={disabled}
        aria-label="Message"
      />
      <button type="button" onClick={onToggleEmoji} className={iconButton} aria-label="Insert emoji">
        <Smile className="size-5" />
      </button>
      <button type="button" onClick={onToggleSticker} className={iconButton} aria-label="Send a sticker">
        <Sticker className="size-5" />
      </button>
    </div>
  );
}
