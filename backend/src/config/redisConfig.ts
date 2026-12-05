import { createClient } from "redis";
import dotenv from "dotenv";
import { memoryStore } from "./memoryStore";

dotenv.config();

const redisUrl = process.env.REDIS_URL?.trim();
const redisHost = process.env.REDIS_HOST?.trim();
const redisPort = Number(process.env.REDIS_PORT);
const hasHostConfig = Boolean(redisHost) && Number.isInteger(redisPort) && redisPort > 0 && redisPort < 65536;

/** Longest wait between reconnect attempts while Redis is down. */
const MAX_RECONNECT_DELAY_MS = 30_000;

const client =
  redisUrl || hasHostConfig
    ? createClient({
        ...(redisUrl ? { url: redisUrl } : {}),
        ...(process.env.REDIS_USERNAME ? { username: process.env.REDIS_USERNAME } : {}),
        ...(process.env.REDIS_PASSWORD ? { password: process.env.REDIS_PASSWORD } : {}),
        // Fail commands at once while disconnected instead of queueing them
        // until the HTTP request times out; the store below falls back to memory.
        disableOfflineQueue: true,
        socket: {
          ...(redisUrl ? {} : { host: redisHost, port: redisPort }),
          connectTimeout: 5_000,
          reconnectStrategy: (retries) => Math.min(1_000 * 2 ** retries, MAX_RECONNECT_DELAY_MS),
        },
      })
    : null;

let warnedAboutFallback = false;
const warnFallback = (reason: string) => {
  if (warnedAboutFallback) return;
  warnedAboutFallback = true;
  console.warn(`[redis] ${reason} Using in-memory storage until Redis is reachable.`);
};

if (client) {
  client.on("ready", () => {
    warnedAboutFallback = false;
    console.log("[redis] ready");
  });
  // One line per outage instead of a stack trace on every retry.
  client.on("error", (err: Error & { code?: string }) => {
    warnFallback(`Redis unavailable (${err.code ?? err.message}).`);
  });
  client.connect().catch(() => undefined);
} else {
  warnFallback("REDIS_URL / REDIS_HOST + REDIS_PORT are not set.");
}

/** Runs the Redis command when connected; otherwise (or if it fails) uses memory. */
async function run<T>(redisCall: () => Promise<T>, memoryCall: () => T): Promise<T> {
  if (!client?.isReady) {
    warnFallback("Redis is not connected.");
    return memoryCall();
  }
  try {
    return await redisCall();
  } catch (error) {
    warnFallback(`Redis command failed (${(error as Error).message}).`);
    return memoryCall();
  }
}

/** Key-value store used across the app: Redis, with an in-memory fallback. */
const redisClient = {
  get: (key: string) => run(() => client!.get(key), () => memoryStore.get(key)),
  set: (key: string, value: string, options?: { EX?: number }) =>
    run(
      () => client!.set(key, value, options?.EX ? { EX: options.EX } : undefined),
      () => memoryStore.set(key, value, options)
    ),
  del: (key: string) => run(() => client!.del(key), () => memoryStore.del(key)),
  ttl: (key: string) => run(() => client!.ttl(key), () => memoryStore.ttl(key)),
  keys: (pattern: string) => run(() => client!.keys(pattern), () => memoryStore.keys(pattern)),
  get isReady(): boolean {
    return Boolean(client?.isReady);
  },
};

export default redisClient;
