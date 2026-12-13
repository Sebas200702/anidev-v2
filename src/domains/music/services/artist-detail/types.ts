/**
 * Types of the artist detail service.
 *
 * @module domains/music/services/artist-detail/types
 */
import type { AnimeCard } from '@anime/types'

/** One page of a list, page from 1. */
export interface ArtistPageRequest {
  page: number
  limit: number
}

/** Anime cards of one page and the total they are paged from. */
export interface ArtistAnimePage {
  list: AnimeCard[]
  total: number
}
