/**
 * Constants for the streaming orchestration service.
 *
 * @module domains/streaming/services/streaming/constants
 */

/** `1080p`, `720p60`: a height followed by `p` and an optional frame rate. */
export const HEIGHT_LABEL_WITH_P = /(?<![\dx])(\d{3,4})p(?:\d{2,3})?(?!\d)/i

/** A label that is just the height (`720`). */
export const HEIGHT_LABEL_BARE = /^\s*(\d{3,4})\s*$/

/** Smallest height a source label may claim. */
export const MIN_LABEL_HEIGHT = 144

/** Largest height a source label may claim. */
export const MAX_LABEL_HEIGHT = 4320

/** Recent failures above which a peer is not offered as an alternative. */
export const ALTERNATIVE_MAX_FAILURES = 0
