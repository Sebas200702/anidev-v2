/**
 * Types of the karaoke timing helpers.
 *
 * @module domains/player/utils/lyric-timing/types
 */

/** One lyric line as `GET /api/music/:id/lyrics` serves it. */
export interface LyricLine {
  timeMs?: number
  text: string
  romaji?: string
  /** Translations of this line by language code (`es`, `zh`). */
  tr?: Record<string, string>
  /** Sample-data shortcuts for `tr.es` / `tr.en`. */
  es?: string
  en?: string
}

/** A word with the time window in which it is sung. */
export interface LyricWord {
  text: string
  startMs: number
  endMs: number
}
