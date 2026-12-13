/**
 * Types of the karaoke timing helpers.
 *
 * @module domains/player/utils/lyric-timing/types
 */

/** One lyric line as `GET /api/music/:id/lyrics` serves it. */
export interface LyricLine {
  timeMs?: number
  /** Where the line stops being sung, when a source says so. */
  endMs?: number
  text: string
  /** Real word timing (absolute song ms); absent: syllable weights apply. */
  words?: LyricWord[]
  romaji?: string
  /** Translations of this line by language code (`es`, `zh`). */
  tr?: Record<string, string>
  /** Sample-data shortcuts for `tr.es` / `tr.en`. */
  es?: string
  en?: string
}

/** A syllable (or kana mora, CJK character) with its sung window. */
export interface LyricSyllable {
  text: string
  startMs: number
  endMs: number
}

/** A word with the time window in which it is sung. */
export interface LyricWord {
  text: string
  startMs: number
  endMs: number
  syllables?: LyricSyllable[]
}
