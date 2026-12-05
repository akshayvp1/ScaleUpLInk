/**
 * In-process stand-in for the few Redis commands the app uses. Used only while
 * Redis is unreachable, so OTPs, resets and presence keep working on a single
 * server (data is lost on restart and not shared between instances).
 */
interface Entry {
  value: string;
  expiresAt: number | null;
}

const entries = new Map<string, Entry>();

const live = (key: string): Entry | null => {
  const entry = entries.get(key);
  if (!entry) return null;
  if (entry.expiresAt !== null && entry.expiresAt <= Date.now()) {
    entries.delete(key);
    return null;
  }
  return entry;
};

const globToRegExp = (pattern: string): RegExp =>
  new RegExp(`^${pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".")}$`);

export const memoryStore = {
  get(key: string): string | null {
    return live(key)?.value ?? null;
  },

  set(key: string, value: string, options?: { EX?: number }): "OK" {
    const expiresAt = options?.EX ? Date.now() + options.EX * 1000 : null;
    entries.set(key, { value, expiresAt });
    return "OK";
  },

  del(key: string): number {
    return live(key) && entries.delete(key) ? 1 : 0;
  },

  /** Same contract as Redis: -2 when missing, -1 without expiry, else seconds left. */
  ttl(key: string): number {
    const entry = live(key);
    if (!entry) return -2;
    if (entry.expiresAt === null) return -1;
    return Math.max(0, Math.ceil((entry.expiresAt - Date.now()) / 1000));
  },

  keys(pattern: string): string[] {
    const matcher = globToRegExp(pattern);
    return [...entries.keys()].filter((key) => live(key) && matcher.test(key));
  },
};
