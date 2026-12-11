/**
 * Types for canonical language normalization and source language metadata.
 *
 * @module domains/streaming/languages/types
 */

/** Subtitle delivery mode for a playback source. */
export type SubtitleType = 'softsub' | 'hardsub' | 'none'

/** Canonical BCP-47 language code paired with a native display label. */
export interface NormalizedSubtitleLanguage {
  code: string
  label: string
}

/** Audio and subtitle delivery metadata attached to each playback source. */
export interface SourceLanguageMetadata {
  audioLanguage: string
  subtitleType: SubtitleType
  hardsubLanguage: string | null
  hasSubtitles: boolean
}

/** Row-level language columns written by the scraper (canonical BCP-47). */
export interface SourceLanguageColumns {
  audioLanguage?: string | null
  hardsubLanguage?: string | null
}
