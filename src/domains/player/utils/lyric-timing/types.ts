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
  es?: string
  en?: string
  translation?: string
}

/** A word with the time window in which it is sung. */
export interface LyricWord {
  text: string
  startMs: number
  endMs: number
}
