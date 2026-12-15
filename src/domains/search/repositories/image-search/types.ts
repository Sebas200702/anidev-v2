/**
 * Types for the image-search catalog matcher repository.
 *
 * @module domains/search/repositories/image-search/types
 */
import type { AnimeDB } from '@anime/types'

/**
 * A catalog anime matched from an image-search result, paired with the
 * signal that produced the match.
 */
export type ImageCatalogMatch = {
  anime: AnimeDB
  matchReason: 'anilist_id' | 'japanese_title' | 'title' | 'synonym'
}
