/**
 * Home feature blocks: one anime per request for the clear-art spotlight and
 * the banner.
 *
 * @module domains/anime/services/anime-feature/service
 * @remarks
 * Reuses the carousel's eligibility (well-known, safe, popularity cap) and
 * theme draw (genre ± era, relaxed when narrow) with the artwork each block
 * needs ({@link ANIME_FEATURE_REQUIRED_MEDIA}). The candidate pool is cached
 * per block and theme; the pick is drawn per request, skipping the anime the
 * page already shows (the carousel slides).
 */
import { animeFeatureCache } from '@anime/cache/anime-feature'
import {
  ANIME_FEATURE_MIN_POOL,
  ANIME_FEATURE_POOL_SIZE,
  ANIME_FEATURE_REQUIRED_MEDIA,
  type AnimeFeatureKind,
} from '@anime/constants'
import { mapAnimeFeature } from '@anime/mappers/anime-feature'
import { animeCarouselRepository } from '@anime/repositories/anime-carousel'
import {
  loadAnimeArtwork,
  pickCarouselCriteria,
  relaxCarouselCriteria,
} from '@anime/services/anime-carousel'
import type {
  AnimeDB,
  AnimeFeature,
  AnimeFeaturePool,
  CarouselCriteria,
} from '@anime/types'
import { rotateFeature } from '@anime/utils/rotate-artwork'
import { withCache } from '@lib/cache'
import { pickOne, type RandomSource } from '@utils/random'

/** Both home feature blocks, each `undefined` when it failed or found nothing. */
export interface HomeFeatures {
  spotlight?: AnimeFeature
  banner?: AnimeFeature
}

/** Eligible anime for a block, relaxing the theme until enough remain. */
const loadEligible = async (
  kind: AnimeFeatureKind,
  criteria: CarouselCriteria
): Promise<AnimeDB[]> => {
  let rows: AnimeDB[] = []
  for (const step of relaxCarouselCriteria(criteria)) {
    rows = await animeCarouselRepository.getPopularWithMedia(
      ANIME_FEATURE_POOL_SIZE,
      step,
      ANIME_FEATURE_REQUIRED_MEDIA[kind]
    )
    if (rows.length >= ANIME_FEATURE_MIN_POOL) break
  }
  return rows
}

const buildPool = async (
  kind: AnimeFeatureKind,
  criteria: CarouselCriteria
): Promise<AnimeFeaturePool> => {
  const animeList = await loadEligible(kind, criteria)
  if (animeList.length === 0) return { items: [] }

  const { mediaByAnime, genresByAnime } = await loadAnimeArtwork(
    animeList.map(({ malId }) => malId)
  )
  return {
    items: animeList.map((anime) =>
      mapAnimeFeature({
        anime,
        media: mediaByAnime[anime.malId] ?? [],
        genres: genresByAnime.get(anime.malId) ?? [],
      })
    ),
  }
}

/** Draws a theme and loads (or reads from cache) the block's candidate pool. */
const loadPool = (kind: AnimeFeatureKind, random: RandomSource) => {
  const criteria = pickCarouselCriteria(random)
  return withCache({
    key: animeFeatureCache.key(kind, criteria),
    getCache: () => animeFeatureCache.get(kind, criteria),
    setCache: (_, value) => animeFeatureCache.set(kind, criteria, value),
    compute: () => buildPool(kind, criteria),
  })
}

/** Picks one anime of a pool, preferring those not already on the page. */
const pickFromPool = (
  pool: AnimeFeaturePool,
  random: RandomSource,
  excludeIds: readonly number[]
): AnimeFeature | undefined => {
  const fresh = pool.items.filter(({ malId }) => !excludeIds.includes(malId))
  const candidates = fresh.length ? fresh : pool.items
  return candidates.length
    ? rotateFeature(pickOne(candidates, random), random)
    : undefined
}

export const animeFeatureService = {
  /**
   * Draws the anime of one feature block.
   *
   * @param kind - `spotlight` (clear art) or `banner` (banner + clear logo)
   * @param random - Uniform source (default `Math.random`)
   * @param excludeIds - Anime already on the page
   * @returns The feature, or `undefined` when no anime has the artwork
   * @throws {InfraError} When the catalog cannot be read
   */
  async getFeature(
    kind: AnimeFeatureKind,
    random: RandomSource = Math.random,
    excludeIds: readonly number[] = []
  ): Promise<AnimeFeature | undefined> {
    return pickFromPool(await loadPool(kind, random), random, excludeIds)
  },

  /**
   * Draws the spotlight and the banner, loading both pools concurrently.
   *
   * @param random - Uniform source (default `Math.random`)
   * @param excludeIds - Anime already on the page (the carousel slides)
   * @returns Both blocks; the banner skips the spotlight's anime. A block
   * whose pool fails to load comes back `undefined` instead of failing the
   * other one.
   *
   * @remarks
   * Only the pool loads are independent; the picks stay ordered so the banner
   * can skip the spotlight.
   */
  async getFeatures(
    random: RandomSource = Math.random,
    excludeIds: readonly number[] = []
  ): Promise<HomeFeatures> {
    const [spotlightPool, bannerPool] = await Promise.allSettled([
      loadPool('spotlight', random),
      loadPool('banner', random),
    ])
    const spotlight =
      spotlightPool.status === 'fulfilled'
        ? pickFromPool(spotlightPool.value, random, excludeIds)
        : undefined
    const banner =
      bannerPool.status === 'fulfilled'
        ? pickFromPool(bannerPool.value, random, [
            ...excludeIds,
            ...(spotlight ? [spotlight.malId] : []),
          ])
        : undefined
    return { spotlight, banner }
  },
}
