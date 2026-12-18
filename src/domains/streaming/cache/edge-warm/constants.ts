/**
 * Constants for the edge-warm state.
 *
 * @module domains/streaming/cache/edge-warm/constants
 */

/**
 * Seconds a warm background fetch holds its lock. Just above the warm total
 * timeout (10 min) so a crashed instance releases it on its own; it also acts
 * as the backoff after a failed warm.
 */
export const EDGE_WARM_LOCK_TTL_SECONDS = 660

/**
 * Longest a warm flag lives. Kept under the edge `s-maxage` of the full
 * variant (24 h) so the flag never outlives the cached copy it vouches for.
 */
export const EDGE_WARM_FLAG_MAX_TTL_SECONDS = 82_800
