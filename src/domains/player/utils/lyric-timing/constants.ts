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

/**
 * Highlights land this early so they meet the sung word: covers the audio
 * output latency between the decoded sample and the speaker.
 */
export const LYRIC_LOOKAHEAD_MS = 100

/** A clock this far from the playback position is a seek: it snaps. */
export const CLOCK_SNAP_MS = 250

/** Share of elapsed time the clock may speed up or slow down to re-anchor. */
export const CLOCK_SLEW = 0.25

/** `timeupdate` re-anchors about every 250 ms; older anchors are not trusted (a resume re-anchors only at its first `timeupdate`). */
export const MAX_EXTRAPOLATE_MS = 400

/** A gap between clock reads beyond this (hidden tab) snaps the clock. */
export const CLOCK_MAX_GAP_MS = 500

/** Going back less than this keeps the current line (clock jitter). */
export const LINE_HYSTERESIS_MS = 80

/** Shortest a sung word is allowed to last in a timed line. */
export const MIN_WORD_MS = 90
