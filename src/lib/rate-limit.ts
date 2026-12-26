export interface RateLimiter {
  /** Returns true and records one hit when `key` is under its limit in the window. */
  allow(key: string): boolean;
}

export interface MemoryRateLimiterOptions {
  /** Maximum allowed hits per key per window. */
  limit: number;
  windowMs: number;
  /** Injectable clock for tests; defaults to `Date.now`. */
  now?: () => number;
}

export const HOUR_MS = 60 * 60 * 1000;
export const DEFAULT_UPLOAD_SIGN_LIMIT = 60;
export const DEFAULT_PUBLISH_LIMIT = 10;

/** Sliding-window in-memory limiter. Rejected calls do not consume quota. */
export function createMemoryRateLimiter({
  limit,
  windowMs,
  now = Date.now,
}: MemoryRateLimiterOptions): RateLimiter {
  const hits = new Map<string, number[]>();

  return {
    allow(key: string): boolean {
      const current = now();
      const windowStart = current - windowMs;
      const recent = (hits.get(key) ?? []).filter(
        (timestamp) => timestamp > windowStart,
      );
      if (recent.length >= limit) {
        hits.set(key, recent);
        return false;
      }
      recent.push(current);
      hits.set(key, recent);
      return true;
    },
  };
}

/** Anything env-like (process.env, a plain object in tests). */
export type EnvRecord = Record<string, string | undefined>;

function positiveIntFromEnv(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function getUploadSignLimitPerHour(
  env: EnvRecord = process.env,
): number {
  return positiveIntFromEnv(
    env.RATE_LIMIT_UPLOADS_PER_HOUR,
    DEFAULT_UPLOAD_SIGN_LIMIT,
  );
}

/** Publish limit (wishes / hour / IP hash), counted in the store by route handlers. */
export function getPublishLimitPerHour(env: EnvRecord = process.env): number {
  return positiveIntFromEnv(
    env.RATE_LIMIT_WISHES_PER_HOUR,
    DEFAULT_PUBLISH_LIMIT,
  );
}

let defaultUploadSignLimiter: { limit: number; limiter: RateLimiter } | null =
  null;

/**
 * Default upload-sign limiter: 60 requests / hour / key, overridable with
 * `RATE_LIMIT_UPLOADS_PER_HOUR`. Rebuilt if the configured limit changes.
 */
export const uploadSignLimiter: RateLimiter = {
  allow(key: string): boolean {
    const limit = getUploadSignLimitPerHour();
    if (!defaultUploadSignLimiter || defaultUploadSignLimiter.limit !== limit) {
      defaultUploadSignLimiter = {
        limit,
        limiter: createMemoryRateLimiter({ limit, windowMs: HOUR_MS }),
      };
    }
    return defaultUploadSignLimiter.limiter.allow(key);
  },
};
