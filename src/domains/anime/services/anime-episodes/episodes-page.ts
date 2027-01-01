/**
 * Cached, paged episode list read (cache -> repository -> mapper).
 *
 * @module domains/anime/services/anime-episodes/episodes-page
 */
import {
  type AnimeEpisodesPage,
  animeEpisodesCache,
} from '@anime/cache/anime-episodes'
import { mapAnimeEpisodeItems } from '@anime/mappers/anime-episode'
import {
  type EpisodesPageInput,
  animeEpisodesRepository,
} from '@anime/repositories/anime-episodes'
import {
  type AnimeKnownOptions,
  assertAnimeExists,
} from '@anime/utils/anime-known'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { loadReleaseContext } from './release-context'

export const loadEpisodesPage = async (
  input: EpisodesPageInput & AnimeKnownOptions
): Promise<StaleResult<AnimeEpisodesPage>> => {
  const { malId, page, limit, order, animeKnown } = input
  return animeEpisodesCache.page.wrapStale(
    malId,
    page,
    limit,
    order,
    async () => {
      if (!animeKnown) await assertAnimeExists(malId)
      const [rows, total, release] = await Promise.all([
        animeEpisodesRepository.getEpisodesPage({ malId, page, limit, order }),
        animeEpisodesRepository.countEpisodes(malId),
        loadReleaseContext(malId),
      ])
      return { list: mapAnimeEpisodeItems(rows, release), total }
    }
  )
}
