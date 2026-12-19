/**
 * Bounded in-process fixed-window rate limiter for high-volume `/media` and `/og` hits.
 *
 * @module middleware/rate-limit/memory-limiter
 * @remarks
 * Keeps per-image cache-hit traffic off Redis (avoiding dozens of Lua `EVAL`
 * round-trips per page load) while still capping flood traffic per IP in
 * memory with a strict entry cap and periodic pruning.
 */
import {
  MEMORY_RATE_LIMIT_MAX_ENTRIES,
  REQUEST_LIMIT_WINDOW_SECONDS,
} from './constants'
import type { RateLimitResult } from './service'

interface WindowEntry {
  count: number
  resetAt: number
}

const WINDOW_MS = REQUEST_LIMIT_WINDOW_SECONDS * 1000
const counters = new Map<string, WindowEntry>()
let lastPrunedAt = 0

const pruneExpired = (now: number): void => {
  for (const [key, entry] of counters) {
    if (entry.resetAt <= now) {
      counters.delete(key)
    }
  }
  lastPrunedAt = now
}

const evictOldest = (maxEntries: number): void => {
  while (counters.size >= maxEntries) {
    const oldestKey = counters.keys().next().value
    if (oldestKey === undefined) break
    counters.delete(oldestKey)
  }
}

/**
 * Enforces a fixed-window rate limit in process memory.
 *
 * @param keys - Bucket keys to increment
 * @param limit - Maximum requests allowed per window
 * @param now - Current epoch timestamp in milliseconds (injectable for tests)
 * @param maxEntries - Maximum tracked keys before evicting oldest entries
 * @returns Whether the request is allowed and the retry-after seconds when blocked
 */
export const enforceMemoryRateLimit = (
  keys: string[],
  limit: number,
  now: number = Date.now(),
  maxEntries: number = MEMORY_RATE_LIMIT_MAX_ENTRIES
): RateLimitResult => {
  if (now - lastPrunedAt >= WINDOW_MS || counters.size >= maxEntries) {
    pruneExpired(now)
  }

  let isBlocked = false
  let maxRetryAfter = 0

  for (const key of keys) {
    const existing = counters.get(key)
    let entry: WindowEntry
    if (!existing || existing.resetAt <= now) {
      if (!existing && counters.size >= maxEntries) {
        evictOldest(maxEntries)
      }
      entry = { count: 1, resetAt: now + WINDOW_MS }
      counters.set(key, entry)
    } else {
      existing.count += 1
      entry = existing
    }

    if (entry.count > limit) {
      isBlocked = true
      const retryAfter = Math.max(1, Math.ceil((entry.resetAt - now) / 1000))
      maxRetryAfter = Math.max(maxRetryAfter, retryAfter)
    }
  }

  return { allowed: !isBlocked, retryAfter: maxRetryAfter }
}

/** Clears all in-process rate-limit counters (for tests). */
export const resetMemoryRateLimiter = (): void => {
  counters.clear()
  lastPrunedAt = 0
}

/** Returns the current number of tracked in-process keys (for tests). */
export const getMemoryRateLimiterSize = (): number => counters.size
