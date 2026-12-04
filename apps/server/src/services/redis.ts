import Redis from "ioredis";

/**
 * Creates a lazy Redis client. The caller owns connection and shutdown.
 * Gameplay must still function in tests without a Redis server.
 */
export function createRedisClient(url: string): Redis {
  return new Redis(url, {
    lazyConnect: true,
    maxRetriesPerRequest: 2
  });
}
