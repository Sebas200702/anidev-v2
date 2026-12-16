/**
 * Constants of the home feature blocks (clear-art spotlight and banner).
 *
 * @module domains/anime/constants/feature
 */
import { CAROUSEL_REQUIRED_MEDIA_TYPES } from './carousel'

/** Home feature blocks drawn from the anime catalog. */
export type AnimeFeatureKind = 'spotlight' | 'banner'

/**
 * Artwork each block needs: the spotlight is built around the clear art; the
 * banner composes the banner with the (English) clear logo, as the carousel.
 */
export const ANIME_FEATURE_REQUIRED_MEDIA: Readonly<
  Record<AnimeFeatureKind, readonly string[]>
> = {
  spotlight: ['clearart'],
  banner: CAROUSEL_REQUIRED_MEDIA_TYPES,
}

/** Candidates loaded (and cached) per block and theme. */
export const ANIME_FEATURE_POOL_SIZE = 24

/** Fewest candidates a theme needs before it is relaxed. */
export const ANIME_FEATURE_MIN_POOL = 6
