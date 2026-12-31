/**
 * Best-effort in-memory sliding-window rate limiter.
 *
 * NOTE: Instance-local memory cannot guarantee global enforcement across
 * multiple serverless instances (e.g., scaled Vercel deployments). For high-traffic
 * public production use, pair with hosting-level WAF/rate limiting or a
 * distributed store (such as Upstash Redis).
 */

interface BucketEntry {
  timestamps: number[];
}

const MAX_REQUESTS = 5;
const WINDOW_MS = 60_000;
const MAX_BUCKETS = 2000;

const buckets = new Map<string, BucketEntry>();

export interface RateLimitDecision {
  readonly allowed: boolean;
  readonly retryAfterSeconds: number;
}

export function extractClientKey(headers: Headers): string {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  return "local-client";
}

export function checkRateLimit(
  clientKey: string,
  nowMs: number = Date.now(),
  maxRequests: number = MAX_REQUESTS,
  windowMs: number = WINDOW_MS
): RateLimitDecision {
  // Periodic cleanup if bucket map grows large.
  if (buckets.size > MAX_BUCKETS) {
    for (const [key, entry] of buckets.entries()) {
      const fresh = entry.timestamps.filter((t) => nowMs - t < windowMs);
      if (fresh.length === 0) {
        buckets.delete(key);
      } else {
        entry.timestamps = fresh;
      }
    }
  }

  const existing = buckets.get(clientKey);
  const recent = existing ? existing.timestamps.filter((t) => nowMs - t < windowMs) : [];

  if (recent.length >= maxRequests) {
    const oldest = recent[0];
    const retryMs = Math.max(1000, windowMs - (nowMs - oldest));
    buckets.set(clientKey, { timestamps: recent });
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil(retryMs / 1000),
    };
  }

  recent.push(nowMs);
  buckets.set(clientKey, { timestamps: recent });
  return {
    allowed: true,
    retryAfterSeconds: 0,
  };
}

export function resetRateLimitStoreForTests(): void {
  buckets.clear();
}
