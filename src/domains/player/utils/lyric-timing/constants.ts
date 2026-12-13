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
