/**
 * Constants for the cross-user source failure memory.
 *
 * @module domains/streaming/cache/source-health/constants
 */

/** Seconds a failure mark lives; set by the first failure only (later ones never re-arm it). */
export const SOURCE_FAILURE_TTL_SECONDS = 1800
