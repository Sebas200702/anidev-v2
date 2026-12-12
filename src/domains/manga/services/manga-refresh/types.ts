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
}
