/**
 * Domain types for the home feature blocks (spotlight and banner).
 *
 * @module domains/anime/types/anime-feature
 */
import type { CarouselItem } from './anime-carousel.d-types'

/**
 * One anime featured by a home block: the carousel slide fields plus the
 * clear art and the facts the blocks print.
 *
 * @remarks
 * Produced by {@link mapAnimeFeature}. Artwork URLs are `''` when the anime
 * lacks that media; each block's service only draws anime that have it.
 */
export interface AnimeFeature extends CarouselItem {
  /** English title when it differs from `title`. */
  altTitle?: string
  /** Character clear art (transparent PNG), or `''`. */
  clearArt: string
  /** Rotation candidates for `clearArt`; consumed (and dropped) per request. */
  clearArtPool?: string[]
  type: string | null
  episodes: number | null
  members: number | null
  /** Detail page of the anime. */
  href: string
}

/** A feature pool cached per theme, sampled per request. */
export interface AnimeFeaturePool {
  items: AnimeFeature[]
}
