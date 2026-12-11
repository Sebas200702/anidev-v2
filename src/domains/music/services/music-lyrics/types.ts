/**
 * @module domains/music/services/music-lyrics/types
 * @remarks Shapes of the lyrics service and of the scraper's lyrics answer.
 */

/** One lyric line served to the client. */
export interface MusicLyricLine {
  timeMs?: number
  text: string
  romaji?: string
  es?: string
  en?: string
  translation?: string
}

/** Lyrics of a track (raw or aligned to a cut). */
export interface MusicLyrics {
  source: string
  synced: boolean
  aligned: boolean
  confidence?: number
  lines: MusicLyricLine[]
  plain?: string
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
