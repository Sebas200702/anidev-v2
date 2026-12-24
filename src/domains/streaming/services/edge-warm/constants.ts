/**
 * Constants for the edge-warm service.
 *
 * @module domains/streaming/services/edge-warm/constants
 */

/** Warm fetches one process runs at the same time. */
export const EDGE_WARM_MAX_CONCURRENT = 2

/** Total time one warm may take, body included. */
export const EDGE_WARM_TIMEOUT_MS = 10 * 60 * 1000

/** Time the check that the CDN kept the file may take. */
export const EDGE_CHECK_TIMEOUT_MS = 10_000
