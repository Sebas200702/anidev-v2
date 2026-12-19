/**
 * Anime episode list pages and episode details.
 *
 * @module domains/anime/cache/anime-episodes/cache
 * @remarks Long TTL: episodes change only through ingestion.
 */
import { defineCache } from '@lib/cache/define-cache'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import type { AnimeEpisodeDetail } from '@anime/types'
import type { AnimeEpisodesPage } from './types'

/** Page of episodes, key `anime:episodes:{malId}:{page}:{limit}`, and one episode, key `anime:episode:{malId}:{number}`. */
export const animeEpisodesCache = {
  page: defineCache<
    AnimeEpisodesPage,
    [malId: number, page: number, limit: number]
  >({
    key: (malId, page, limit) =>
      `${CacheKeyPrefix.AnimeEpisodes}:${malId}:${page}:${limit}`,
    ttl: CacheTtl.Long,
  }),
  episode: defineCache<AnimeEpisodeDetail, [malId: number, number: number]>({
    key: (malId, number) => `${CacheKeyPrefix.AnimeEpisode}:${malId}:${number}`,
    ttl: CacheTtl.Long,
  }),
}
