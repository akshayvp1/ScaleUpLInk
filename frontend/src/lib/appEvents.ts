/**
 * Tiny typed event bus on top of `window` for cross-tree UI signals
 * (e.g. "a post was created" from the global create button → the feed).
 */
import type { FeedPost } from "../types/feed.types";

interface AppEventMap {
  "feed:post-created": FeedPost;
  "subscription:required": { message: string };
  "stories:changed": undefined;
  "settings:changed": undefined;
}

type AppEventName = keyof AppEventMap;

export function emitAppEvent<K extends AppEventName>(name: K, detail: AppEventMap[K]): void {
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

export function onAppEvent<K extends AppEventName>(name: K, handler: (detail: AppEventMap[K]) => void): () => void {
  const listener = (event: Event) => handler((event as CustomEvent<AppEventMap[K]>).detail);
  window.addEventListener(name, listener);
  return () => window.removeEventListener(name, listener);
}
