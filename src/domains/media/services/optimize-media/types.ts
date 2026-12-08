/**
 * Types for the optimize-media service unit.
 *
 * @module domains/media/services/optimize-media/types
 */

/** Callbacks the caller injects into {@link optimizeMedia}. */
export interface OptimizeMediaHooks {
  /**
   * Runs on a cache miss, before any origin fetch or optimization. Rejecting
   * (e.g. with `RateLimitedError`) aborts the request without upstream work.
   */
  onCacheMiss?: () => Promise<void>
}
