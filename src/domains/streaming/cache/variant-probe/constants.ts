/**
 * Constants for the variant probe cache.
 *
 * @module domains/streaming/cache/variant-probe/constants
 */

/** Seconds a probe result lives: sibling ladders of a source rarely change. */
export const VARIANT_PROBE_TTL_SECONDS = 7 * 24 * 60 * 60
