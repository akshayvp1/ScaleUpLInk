import emojiData from "./emojiData.json";

export interface EmojiEntry {
  char: string;
  name: string;
  keywords?: string;
}

export interface EmojiCategory {
  id: string;
  label: string;
  icon: string;
  emojis: EmojiEntry[];
}

export const EMOJI_CATEGORIES: EmojiCategory[] = emojiData;

const RECENT_KEY = "scaleup-chat-recent-emojis";
const MAX_RECENT = 16;

export function readRecentEmojis(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string").slice(0, MAX_RECENT)
      : [];
  } catch {
    return [];
  }
}

/** Moves `emoji` to the front of the recent list and persists it. */
export function rememberEmoji(recent: string[], emoji: string): string[] {
  const next = [emoji, ...recent.filter((item) => item !== emoji)].slice(0, MAX_RECENT);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Storage may be unavailable in private mode.
  }
  return next;
}

export function searchEmojis(query: string): EmojiEntry[] | null {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return null;
  return EMOJI_CATEGORIES.flatMap((category) =>
    category.emojis.filter((emoji) =>
      `${emoji.name} ${emoji.keywords ?? ""} ${category.label}`.toLowerCase().includes(normalized)
    )
  );
}
