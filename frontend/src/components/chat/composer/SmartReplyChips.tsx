interface SmartReplyChipsProps {
  suggestions?: string[];
  onPick?: (text: string) => void;
}

/** Quick-reply chips (e.g. AI suggestions) shown above the input. */
export function SmartReplyChips({ suggestions, onPick }: SmartReplyChipsProps) {
  if (!suggestions || suggestions.length === 0) return null;

  return (
    <div className="mb-2 flex gap-2 overflow-x-auto pb-0.5" aria-label="Suggested replies">
      {suggestions.map((suggestion) => (
        <button
          key={suggestion}
          type="button"
          onClick={() => onPick?.(suggestion)}
          className="shrink-0 rounded-full border border-primary/30 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
        >
          {suggestion}
        </button>
      ))}
    </div>
  );
}
