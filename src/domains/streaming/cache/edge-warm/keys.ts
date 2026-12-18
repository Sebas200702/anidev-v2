/**
 * Dragonfly keys for the edge-warm state.
 *
 * @module domains/streaming/cache/edge-warm/keys
 */

/** Flag set once the edge holds the whole `full` object of a source and expiry. */
export const buildEdgeWarmKey = (sourceId: string, expiry: string): string =>
  `edge-warm:${sourceId}:${expiry}`

/** Cross-instance lock so only one instance warms a source and expiry. */
export const buildEdgeWarmLockKey = (
  sourceId: string,
  expiry: string
): string => `edge-warm-lock:${sourceId}:${expiry}`
