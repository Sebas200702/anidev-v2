/**
 * Application service for the anime episode catalog.
 *
 * @module domains/anime/services/anime-episodes/service
 */
import { episodeNotFound } from '@anime/errors'
import {
  type AnimeEpisodesPage,
  animeEpisodesCache,
} from '@anime/cache/anime-episodes'
import {
  mapAnimeEpisodeDetail,
  mapAnimeEpisodeItems,
} from '@anime/mappers/anime-episode'
import {
  type EpisodesPageInput,
  animeEpisodesRepository,
} from '@anime/repositories/anime-episodes'
import type { AnimeEpisodeDetail } from '@anime/types'
import { cacheGet, cacheSet, withStaleCache } from '@lib/cache'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { CacheTtl } from '@lib/cache/config'
import { providerClient } from '../../../streaming/services/provider-client'
import { streamingService } from '../../../streaming/services/streaming'
import { assertAnimeExists } from './helpers'

const setStale = <T>(key: string, value: T) =>
  cacheSet(key, value, { ttlSeconds: CacheTtl.Stale })

/**
 * Coordinates repository access, mapping and caching for episode reads.
 *
 * @remarks
 * **Pipeline:** cache → repository (page + count in parallel) → mapper → cache.
 * Not-found outcomes are domain errors: never cached, never stale-served.
 *
 * @see {@link animeEpisodesCache}
 */
export const animeEpisodesService = {
  /**
   * Loads one page of an anime's episodes plus the total count.
   *
   * @param input - `{ malId, page, limit }`
   * @returns `{ value: { list, total }, isStale }`
   *
   * @throws {AnimeNotFoundError} When the anime is missing or adult
   * @throws {InfraError} On database/cache failure with no stale copy
   *
   * @example
   * ```typescript
   * const { value } = await animeEpisodesService.getEpisodes({ malId: 1, page: 1, limit: 24 })
   * // value.list[0] → { id, number: 1, title: 'Asteroid Blues', duration, aired }
   * ```
   */
  async getEpisodes(
    input: EpisodesPageInput
  ): Promise<StaleResult<AnimeEpisodesPage>> {
    const { malId, page, limit } = input
    const key = animeEpisodesCache.pageKey(malId, page, limit)
    return withStaleCache({
      key,
      staleKey: `${key}:stale`,
      getCache: () => animeEpisodesCache.getPage(malId, page, limit),
      getStaleCache: (staleKey) => cacheGet<AnimeEpisodesPage>(staleKey),
      setCache: (_, value) =>
        animeEpisodesCache.setPage(malId, page, limit, value),
      setStaleCache: setStale,
      compute: async () => {
        await assertAnimeExists(malId)
        const [rows, total] = await Promise.all([
          animeEpisodesRepository.getEpisodesPage(input),
          animeEpisodesRepository.countEpisodes(malId),
        ])
        return { list: mapAnimeEpisodeItems(rows), total }
      },
    })
  },

  /**
   * Loads one episode by number, with its synopsis and freshly minted playback.
   *
   * @remarks
   * Signed playback URLs are NEVER cached in Redis/Dragonfly: episode metadata
   * is resolved through {@link withStaleCache} with an empty playback shell,
   * and signed `playback` sources/subtitles are minted fresh per request via
   * {@link streamingService.getEpisodePlayback}.
   *
   * @param malId - Parent anime MAL ID
   * @param number - Episode number
   * @returns `{ value: AnimeEpisodeDetail, isStale }`
   *
   * @throws {AnimeNotFoundError} When the anime is missing
   * @throws {EpisodeNotFoundError} When the anime exists but the episode does not
   * @throws {InfraError} On database/cache failure with no stale copy
   */
  async getEpisode(
    malId: number,
    number: number,
    options?: { refresh?: boolean }
  ): Promise<StaleResult<AnimeEpisodeDetail>> {
    const key = animeEpisodesCache.episodeKey(malId, number)
    const { value: episode, isStale } = await withStaleCache({
      key,
      staleKey: `${key}:stale`,
      getCache: () => animeEpisodesCache.getEpisode(malId, number),
      getStaleCache: (staleKey) => cacheGet<AnimeEpisodeDetail>(staleKey),
      setCache: (_, value) =>
        animeEpisodesCache.setEpisode(malId, number, value),
      setStaleCache: setStale,
      compute: async () => {
        await assertAnimeExists(malId)
        const row = await animeEpisodesRepository.getEpisodeByNumber(
          malId,
          number
        )
        if (row) return mapAnimeEpisodeDetail(row)
        throw episodeNotFound(malId, number)
      },
    })

    let playback = await streamingService.getEpisodePlayback(episode.id)
    const shouldRefresh =
      Boolean(options?.refresh) ||
      (playback.sub.length === 0 && playback.dub.length === 0)

    if (shouldRefresh) {
      const resolved = await providerClient.requestEpisodeResolve({
        malId,
        episodeNumber: number,
        episodeId: episode.id,
        forceRefresh: Boolean(options?.refresh),
      })
      if (resolved) {
        playback = await streamingService.getEpisodePlayback(episode.id)
      }
    }

    return {
      value: { ...episode, playback },
      isStale,
    }
  },
}
