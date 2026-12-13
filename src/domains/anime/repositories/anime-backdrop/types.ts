/**
 * Types of the anime backdrop repository.
 *
 * @module domains/anime/repositories/anime-backdrop/types
 */
import type { ANIME_BACKDROP_MEDIA_TYPES } from '@anime/constants'

/** The anime and the media type that supply a backdrop. */
export interface AnimeBackdropRow {
  animeId: number
  mediaType: (typeof ANIME_BACKDROP_MEDIA_TYPES)[number]
}
