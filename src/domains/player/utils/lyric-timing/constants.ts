/**
 * Constants of the karaoke timing helpers.
 *
 * @module domains/player/utils/lyric-timing/constants
 */

/** Length given to the last line, which has no next line to end it. */
export const LAST_LINE_MS = 5000

/** Longest a single line is allowed to stay active (long instrumentals). */
export const MAX_LINE_MS = 12_000

/** Enhanced LRC word tag: `<mm:ss.xx>`. */
export const WORD_TAG = /<(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?>/g

/** Pause weight between words and for each punctuation mark. */
export const PAUSE_WEIGHT = 0.25

/** Longest a weight unit is sung, so short lines do not drag to the next one. */
export const MAX_UNIT_MS = 350

/** A syllable sung longer than this swells letter by letter. */
export const LONG_SYLLABLE_MS = 700

/** Most letters a swelling syllable is split into. */
export const MAX_SWELL_LETTERS = 12
