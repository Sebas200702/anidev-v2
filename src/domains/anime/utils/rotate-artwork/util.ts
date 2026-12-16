/**
 * Request-time artwork rotation for the carousel and the home features.
 *
 * @module domains/anime/utils/rotate-artwork/util
 * @remarks
 * Pools are cached with every acceptable variant per anime
 * ({@link buildArtworkPool}); the variant shown is drawn here, per request,
 * so a warm cache still serves different images on each reload.
 */
import type { AnimeFeature, CarouselItem } from '@anime/types'
import { pickOne, type RandomSource } from '@utils/random'

/** A random pool entry, or `current` when the pool is empty or absent. */
const draw = (
  current: string,
  pool: readonly string[] | undefined,
  random: RandomSource
): string => (pool?.length ? pickOne(pool, random) : current)

/**
 * Swaps a slide's banner for a random variant of its pool.
 *
 * @param item - Slide (or feature) with its `bannerPool`
 * @param random - Uniform source; injectable for tests
 * @returns The same shape with a drawn `bannerImage` and no pool
 */
export const rotateCarouselItem = <T extends CarouselItem>(
  item: T,
  random: RandomSource = Math.random
): Omit<T, 'bannerPool'> => {
  const { bannerPool, ...slide } = item
  return { ...slide, bannerImage: draw(slide.bannerImage, bannerPool, random) }
}

/**
 * Swaps a feature's banner and clear art for random variants of their pools.
 *
 * @param feature - Feature with its `bannerPool` and `clearArtPool`
 * @param random - Uniform source; injectable for tests
 * @returns The feature with drawn artwork and no pools
 */
export const rotateFeature = (
  feature: AnimeFeature,
  random: RandomSource = Math.random
): AnimeFeature => {
  const { clearArtPool, ...rest } = rotateCarouselItem(feature, random)
  return { ...rest, clearArt: draw(rest.clearArt, clearArtPool, random) }
}
