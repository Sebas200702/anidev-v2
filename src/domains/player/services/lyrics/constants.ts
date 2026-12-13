/**
 * Constants of the lyrics service.
 *
 * @module domains/player/services/lyrics/constants
 */

/** `localStorage` key of the lyric preferences. */
export const LYRICS_PREFS_KEY = 'anidev:player:lyrics-prefs'

/** Layers shown the first time. */
export const DEFAULT_LAYERS = ['original', 'es'] as const

/** Largest offset either way, and the size of one step. */
export const MAX_OFFSET_MS = 10_000
export const OFFSET_STEP_MS = 100

/** A cut still being aligned is asked again after this long, at most thrice. */
export const PENDING_RETRY_MS = 30_000
export const MAX_PENDING_RETRIES = 3

/** `localStorage` keys of the per-song offset and "fit to this version". */
export const LYRICS_OFFSET_KEY_PREFIX = 'anidev:lyrics:offset'
export const LYRICS_FIT_KEY_PREFIX = 'anidev:lyrics:fit'
