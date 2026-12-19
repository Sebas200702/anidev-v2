/**
 * Types of the printed-media detail caches.
 *
 * @module domains/manga/cache/manga-detail/cache-types
 */
import type { AnimeCard } from '@anime/types'
import type { MangaRelatedWork } from '@manga/mappers/manga-related'

/** Cached related section of the page: adapted anime and related printed works. */
export interface MangaRelatedSection {
  relatedAnime: AnimeCard[]
  relatedWorks: MangaRelatedWork[]
}
