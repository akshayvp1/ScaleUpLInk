import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { EMOJI_CATEGORIES, readRecentEmojis, rememberEmoji, searchEmojis } from "./emoji/emojiCategories";
import { EmojiGrid, EmojiSectionLabel } from "./emoji/EmojiGrid";

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
}

export default function EmojiPicker({ onSelect }: EmojiPickerProps) {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState(EMOJI_CATEGORIES[0]?.id ?? "");
  const [recent, setRecent] = useState<string[]>(readRecentEmojis);

  const searchResults = useMemo(() => searchEmojis(query), [query]);
  const currentCategory = EMOJI_CATEGORIES.find((category) => category.id === activeCategory);

  const handleSelect = (emoji: string) => {
    setRecent(rememberEmoji(recent, emoji));
    onSelect(emoji);
  };

  return (
    <div className="w-[20rem] max-w-[calc(100vw-2rem)]">
      <div className="relative mb-2">
        <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search emojis..."
          className="h-8 w-full rounded-lg border border-border bg-background pl-8 pr-8 text-xs outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            aria-label="Clear emoji search"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {!searchResults && (
        <div className="mb-2 flex items-center justify-between gap-0.5 overflow-x-auto pb-1">
          {EMOJI_CATEGORIES.map((category) => (
            <button
              key={category.id}
              type="button"
              title={category.label}
              onClick={() => setActiveCategory(category.id)}
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-base transition-colors ${
                activeCategory === category.id ? "bg-primary/10 ring-1 ring-primary/30" : "hover:bg-accent"
              }`}
            >
              {category.icon}
            </button>
          ))}
        </div>
      )}

      <div className="max-h-56 overflow-y-auto pr-1">
        {searchResults ? (
          searchResults.length > 0 ? (
            <EmojiGrid emojis={searchResults} onSelect={handleSelect} />
          ) : (
            <p className="py-8 text-center text-xs text-muted-foreground">No emojis found for “{query}”</p>
          )
        ) : (
          <div className="space-y-3">
            {recent.length > 0 && (
              <div>
                <EmojiSectionLabel>Recently used</EmojiSectionLabel>
                <EmojiGrid emojis={recent.map((char) => ({ char, name: char }))} onSelect={handleSelect} />
              </div>
            )}
            {currentCategory && (
              <div>
                <EmojiSectionLabel>{currentCategory.label}</EmojiSectionLabel>
                <EmojiGrid emojis={currentCategory.emojis} onSelect={handleSelect} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
