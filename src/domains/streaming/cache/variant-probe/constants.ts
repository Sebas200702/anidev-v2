/**
 * Constants for the variant probe cache.
 *
 * @module domains/streaming/cache/variant-probe/constants
 */

/** Seconds a probe result with siblings lives: ladders of a source rarely change. */
export const VARIANT_PROBE_TTL_SECONDS = 7 * 24 * 60 * 60

/** Seconds a "no siblings" result lives: short, so a hiccup never sticks. */
export const VARIANT_PROBE_NEGATIVE_TTL_SECONDS = 30 * 60

/** Redis read deadline: a slow store must not delay the manifest. */
export const VARIANT_PROBE_READ_TIMEOUT_MS = 300

/** Minimum gap between two fail-open warnings, so an outage cannot flood logs. */
export const VARIANT_PROBE_WARN_INTERVAL_MS = 60_000

/** Most heights a stored entry may list (the ladder has at most 4 siblings). */
export const VARIANT_PROBE_MAX_HEIGHTS = 8
