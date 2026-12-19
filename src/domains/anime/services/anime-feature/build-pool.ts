/**
 * Builds the candidate pool of a home feature block from the catalog.
 *
 * @module domains/anime/services/anime-feature/build-pool
 */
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
  relaxCarouselCriteria,
} from '@anime/services/anime-carousel'
import type { AnimeDB, AnimeFeaturePool, CarouselCriteria } from '@anime/types'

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

export const buildPool = async (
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
