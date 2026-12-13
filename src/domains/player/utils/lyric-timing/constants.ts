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

/**
 * Word sync policy of the lyric view: `auto` gates per line by timing
 * quality, `word` always fills words, `line` only highlights the line.
 */
export type LyricsSyncMode = 'auto' | 'word' | 'line'

/** Global switch; the viewer's `sync` preference narrows it. */
export const LYRICS_WORD_SYNC_MODE: LyricsSyncMode = 'auto'

/** A line keeps word sync only when its timing score reaches this. */
export const WORD_SYNC_MIN_LINE_SCORE = 0.7

/** Song average below this turns word sync off for the whole song. */
export const WORD_SYNC_MIN_SONG_SCORE = 0.5

/** Recognised word durations outside this range are implausible. */
export const PLAUSIBLE_WORD_MS: readonly [number, number] = [120, 2500]

/** Share of the line the recognised words should cover at least. */
export const MIN_WORD_COVERAGE = 0.5

/** An ASR word matches a lyric token from this similarity (0-1). */
export const ANCHOR_MIN_SIMILARITY = 0.75

/** Recognised words skipped at most while looking for a token's match. */
export const ANCHOR_MAX_SKIP = 2

/** Starts this close to a multiple of the step look quantised. */
export const QUANTISE_STEP_MS = 500
export const QUANTISE_TOLERANCE_MS = 40
