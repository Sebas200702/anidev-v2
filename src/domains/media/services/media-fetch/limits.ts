/**
 * Upstream throttling knobs for raw media fetches.
 *
 * @module domains/media/services/media-fetch/limits
 * @remarks
 * Hosts such as `v.animethemes.moe` sit behind an nginx that answers `503`
 * to bursts of ranged requests, so concurrency per host is capped and
 * transient failures are retried with spaced, jittered delays.
 */

/** Concurrent upstream handshakes allowed per host. */
export const HOST_MAX_CONCURRENT = 2

/** Longest a request waits for a host slot before failing as throttled. */
export const HOST_QUEUE_TIMEOUT_MS = 10_000

/** Statuses worth retrying: throttling and short-lived gateway failures. */
export const RETRYABLE_STATUSES: ReadonlySet<number> = new Set([
  429, 502, 503, 504,
])

/** Statuses that, once retries are spent, mean "throttled" (503 + Retry-After). */
export const THROTTLED_STATUSES: ReadonlySet<number> = new Set([429, 503])

/** Base delay per retry (ms); the array length is the retry count. */
export const RETRY_BASE_DELAYS_MS: readonly number[] = [300, 900, 2000]

/** Upper bound (ms) for honoring an upstream `Retry-After` header. */
export const MAX_RETRY_AFTER_MS = 5_000
