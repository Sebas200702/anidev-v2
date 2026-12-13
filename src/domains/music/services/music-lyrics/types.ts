/**
 * @module domains/music/services/music-lyrics/types
 * @remarks Shapes of the lyrics service and of the scraper's lyrics answer.
 */

/** A word (and optionally its syllables) with absolute song times. */
export interface MusicLyricWord {
  text: string
  startMs: number
  endMs: number
  syllables?: { text: string; startMs: number; endMs: number }[]
}

/** One lyric line served to the client. */
export interface MusicLyricLine {
  timeMs?: number
  endMs?: number
  /** Real word timing when a source has it (optional, additive). */
  words?: MusicLyricWord[]
  text: string
  romaji?: string
  /** Legacy per-line translations of aligned cuts; folded into `translations`. */
  es?: string
  en?: string
  /** Generic scraper translation; folded into `translations` by language. */
  translation?: string
}

/** One translation of the whole lyrics, aligned to `lines` by index. */
export interface MusicLyricTranslation {
  /** Where it came from: a lyrics source or `machine`. */
  source: string
  /** Honest language name (`Chinese`, `Spanish`). */
  label: string
  lines: (string | null)[]
}

/** A translation that can be produced on request. */
export interface MusicLyricOnDemand {
  code: string
  label: string
}

/** Lyrics of a track (raw or aligned to a cut). */
export interface MusicLyrics {
  source: string
  synced: boolean
  aligned: boolean
  confidence?: number
  lines: MusicLyricLine[]
  plain?: string
  /** Language of the original text (`und` when it cannot be told). */
  language?: string
  romajiStatus?: 'ready' | 'partial' | 'latin' | 'unavailable'
  /** Translations by language code. */
  translations?: Record<string, MusicLyricTranslation>
  /** Languages the translation provider can add with `?lang=`. */
  onDemand?: MusicLyricOnDemand[]
}

/** Result of {@link musicLyricsService.getLyrics}. */
export interface MusicLyricsResult {
  lyrics: MusicLyrics | null
  cutStatus?: string
}

/** `lyrics` object of the scraper's `/v1/resolve-lyrics` answer. */
export interface ScraperLyrics {
  source: string
  synced: boolean
  lrc?: string
  plain?: string
  translation?: string
  matchScore?: number
}
