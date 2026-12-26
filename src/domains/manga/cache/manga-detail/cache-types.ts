/**
 * Types of the printed-media detail caches.
 *
 * @module domains/manga/cache/manga-detail/cache-types
 */
import type { AnimeCard } from '@anime/types'
import type { MangaRelatedWork } from '@manga/mappers/manga-related'
import type { ReadingOrderEntry } from '@manga/mappers/reading-order'

/** Cached related section of the page: adaptations, relations and reading order. */
export interface MangaRelatedSection {
  relatedAnime: AnimeCard[]
  relatedWorks: MangaRelatedWork[]
  /** Sequel / prequel chain; `[]` for a single title. */
  readingOrder: ReadingOrderEntry[]
}
