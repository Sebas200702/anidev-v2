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
    const criteria = pickCarouselCriteria(random)
    const pool = await withCache({
      key: animeFeatureCache.key(kind, criteria),
      getCache: () => animeFeatureCache.get(kind, criteria),
      setCache: (_, value) => animeFeatureCache.set(kind, criteria, value),
      compute: () => buildPool(kind, criteria),
    })
    const fresh = pool.items.filter(({ malId }) => !excludeIds.includes(malId))
    const candidates = fresh.length ? fresh : pool.items
    return candidates.length
      ? rotateFeature(pickOne(candidates, random), random)
      : undefined
  },
}
