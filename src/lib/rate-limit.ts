import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

// Define a cache to reuse the Rate Limiter instance if the environment allows
let rateLimiterInstance: Ratelimit | null = null;

/**
 * Mendapatkan instance Upstash Rate Limiter (Sliding Window, 10 requests / 1 minute)
 */
export function getRateLimiter() {
  if (rateLimiterInstance) return rateLimiterInstance;

  // Hanya inisialisasi jika UPSTASH URL dan Token tersedia
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    console.warn("⚠️ UPSTASH_REDIS credentials missing, Rate Limiter is disabled.");
    return null;
  }

  const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });

  rateLimiterInstance = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(10, "1 m"), // 10 request per menit
    analytics: true,
  });

  return rateLimiterInstance;
}
