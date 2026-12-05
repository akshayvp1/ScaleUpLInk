import redisClient from "../config/redisConfig";

const REDIS_TIMEOUT_MS = 1500;
const PRESENCE_TTL_SECONDS = 120;

/**
 * Resolves `operation`, or `fallback` if it rejects or Redis takes longer
 * than REDIS_TIMEOUT_MS. Redis must never block messaging or call signalling.
 */
export const withRedisTimeout = async <T>(operation: Promise<T>, fallback: T): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race([
      operation,
      new Promise<T>((resolve) => {
        timer = setTimeout(() => resolve(fallback), REDIS_TIMEOUT_MS);
      }),
    ]);
  } catch {
    return fallback;
  } finally {
    if (timer) clearTimeout(timer);
  }
};

const refreshOnlineKey = (userId: string) =>
  withRedisTimeout(redisClient.set(`online:${userId}`, "1", { EX: PRESENCE_TTL_SECONDS }), "OK");

/**
 * Presence registry. A local per-instance socket count keeps messaging and
 * call signalling working even if Redis is unavailable or slow; Redis only
 * shares presence between instances, via an expiring `online:<id>` key so a
 * crashed server cannot leave users "online" forever.
 */
export const createPresence = () => {
  const localOnlineSockets = new Map<string, number>();

  const markUserOnline = (userId: string): void => {
    localOnlineSockets.set(userId, (localOnlineSockets.get(userId) ?? 0) + 1);
  };

  const markUserOffline = (userId: string): void => {
    const nextCount = (localOnlineSockets.get(userId) ?? 0) - 1;
    if (nextCount > 0) localOnlineSockets.set(userId, nextCount);
    else localOnlineSockets.delete(userId);
  };

  const isUserLocallyOnline = (userId: string): boolean =>
    (localOnlineSockets.get(userId) ?? 0) > 0;

  const isUserOnline = async (userId: string): Promise<boolean> => {
    if (isUserLocallyOnline(userId)) return true;
    return Boolean(await withRedisTimeout(redisClient.get(`online:${userId}`), null));
  };

  const getOnlineUserIds = async (): Promise<string[]> => {
    const keys = await withRedisTimeout(redisClient.keys("online:*"), [] as string[]);
    const onlineUserIds = new Set(localOnlineSockets.keys());
    keys.forEach((key) => onlineUserIds.add(key.replace("online:", "")));
    return [...onlineUserIds];
  };

  /**
   * Best-effort Redis presence for a newly connected socket. Runs in the
   * background so Redis cannot delay handler registration. Returns the
   * heartbeat timer that keeps the `online:` key alive.
   */
  const persistOnline = (userId: string, socketId: string): ReturnType<typeof setInterval> => {
    void (async () => {
      try {
        await withRedisTimeout(redisClient.set(`socket:${userId}`, socketId), "OK");
        await refreshOnlineKey(userId);
      } catch (error) {
        console.error("Redis online status error:", error);
      }
    })();

    return setInterval(() => {
      void refreshOnlineKey(userId);
    }, (PRESENCE_TTL_SECONDS * 1000) / 2);
  };

  const clearPersistedOnline = (userId: string): void => {
    void withRedisTimeout(
      Promise.all([redisClient.del(`socket:${userId}`), redisClient.del(`online:${userId}`)]),
      [0, 0]
    );
  };

  return {
    markUserOnline,
    markUserOffline,
    isUserLocallyOnline,
    isUserOnline,
    getOnlineUserIds,
    persistOnline,
    clearPersistedOnline,
  };
};

export type Presence = ReturnType<typeof createPresence>;
