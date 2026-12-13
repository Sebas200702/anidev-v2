/**
 * Types for the manga chapter refresher.
 *
 * @module domains/manga/services/manga-refresh/types
 */

/** Coordinates the scraper needs to resolve the chapters of one manga. */
export interface MangaRefreshTarget {
  malId: number
  title?: string
  synonyms?: string[]
  languages?: string[]
  /** Scopes state, cooldown and in-flight to one language; also sent to the scraper as a hint. */
  language?: string
}
