/**
 * Bootstrap fixture for the home feature blocks (spotlight, banner).
 *
 * @module domains/anime/fixtures/anime-feature
 * @remarks
 * Typed as {@link AnimeFeature}, so a schema change fails the build.
 */
import type { AnimeFeature } from '@anime/types'
import { carouselItemFixture } from './carousel-item'

/** A featured anime with every field populated. */
export const animeFeatureFixture: AnimeFeature = {
  ...carouselItemFixture,
  altTitle: 'Code Geass: Lelouch of the Rebellion',
  clearArt: '/placeholder.webp',
  type: 'TV',
  episodes: 25,
  members: 2_100_000,
  href: '/anime/1575',
}
