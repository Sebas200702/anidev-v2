/**
 * Constants for the variant probe service.
 *
 * @module domains/streaming/services/variant-probe/constants
 */

/**
 * Deadline of one HEAD probe, DNS resolution included: a slow sibling must not
 * hold a probe open.
 */
export const VARIANT_PROBE_TIMEOUT_MS = 2500

/** Content types a live sibling playlist answers with. */
export const PLAYLIST_CONTENT_TYPE = /mpegurl/i

/** Status above which (and `429`) an answer says nothing about the sibling. */
export const TRANSIENT_STATUS_FLOOR = 500

/** Minimum gap before an incomplete probe of the same source is retried. */
export const VARIANT_PROBE_RETRY_COOLDOWN_MS = 60_000
