/**
 * Constants for the composite source reference.
 *
 * @module domains/streaming/source-ref/constants
 */

/** Audio variants a source can carry. */
export const SOURCE_AUDIO_TRACKS = ['sub', 'dub'] as const

/** Provider keys that are safe to embed in a URL path segment. */
export const PROVIDER_KEY_PATTERN = /^[A-Za-z0-9_-]{1,32}$/

/** Full shape of a ref: `{episodeId}.{provider}.{audio}`. */
export const SOURCE_REF_PATTERN = /^\d{1,15}\.[A-Za-z0-9_-]{1,32}\.(?:sub|dub)$/
