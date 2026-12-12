/**
 * Constants for the variant probe service.
 *
 * @module domains/streaming/services/variant-probe/constants
 */

/** Per-candidate HEAD timeout: a slow sibling must not delay the manifest. */
export const VARIANT_PROBE_TIMEOUT_MS = 2500

/** Content types a live sibling playlist answers with. */
export const PLAYLIST_CONTENT_TYPE = /mpegurl/i
