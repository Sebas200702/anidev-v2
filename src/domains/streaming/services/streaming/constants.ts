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

/** Path segment that selects the cacheable whole-object variant of an mp4. */
export const FULL_VARIANT_SEGMENT = 'full'

/**
 * Width of the fixed windows the `full` variant's expiry is rounded up to
 * (7 days), so its URL, and therefore its CDN cache key, stays stable for days.
 */
export const FULL_VARIANT_WINDOW_SECONDS = 604_800

/** Shortest lifetime a freshly minted `full` URL is guaranteed to have. */
export const FULL_VARIANT_MIN_TTL_SECONDS = 86_400

/** MPEG-TS packet sync byte, repeated every {@link TS_PACKET_SIZE} bytes. */
export const TS_SYNC_BYTE = 0x47

/** MPEG-TS packet length; a second sync byte sits at this offset. */
export const TS_PACKET_SIZE = 188

/** Bytes needed to confirm two consecutive TS sync bytes. */
export const SEGMENT_PEEK_BYTES = TS_PACKET_SIZE + 1

/** ISO-BMFF box names (at byte offset 4) that mark an fMP4 segment. */
export const ISO_BMFF_BOXES: ReadonlySet<string> = new Set([
  'ftyp',
  'styp',
  'moof',
  'sidx',
  'sidr',
  'moov',
])

/** Upstream types that disguise media; only these are sniffed. */
export const DISGUISE_MIME = /^(image\/|text\/|application\/octet-stream$)/i

/**
 * Minimum gap between two failure records of the same source triggered by
 * sub-request upstream errors; one dead CDN fails dozens of segments at once.
 */
export const UPSTREAM_FAILURE_RECORD_WINDOW_SECONDS = 30

/** Upstream statuses below 500 that still mean the source's link is dead. */
export const DEAD_LINK_STATUSES: ReadonlySet<number> = new Set([403, 404, 410])
