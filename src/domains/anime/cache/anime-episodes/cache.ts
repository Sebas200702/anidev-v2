/**
 * Anime episode list pages and episode details.
 *
 * @module domains/anime/cache/anime-episodes/cache
 * @remarks Long TTL: episodes change only through ingestion.
 */
import { defineCache } from '@lib/cache/define-cache'
import { CACHE_VERSIONS } from '@lib/cache/versions'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import type { AnimeEpisodeDetail } from '@anime/types'
import type { AnimeEpisodesPage } from './types'

/** Page of episodes, key `anime:episodes:v{n}:{malId}:{page}:{limit}[:newest]`, and one episode, key `anime:episode:v{n}:{malId}:{number}`. */
export const animeEpisodesCache = {
  page: defineCache<
    AnimeEpisodesPage,
    [malId: number, page: number, limit: number, order?: 'newest']
  >({
    key: (malId, page, limit, order) => {
      const suffix = order ? `:${order}` : ''
      return `${CacheKeyPrefix.AnimeEpisodes}:v${CACHE_VERSIONS.animeEpisodes}:${malId}:${page}:${limit}${suffix}`
    },
    ttl: CacheTtl.Long,
  }),
  episode: defineCache<AnimeEpisodeDetail, [malId: number, number: number]>({
    key: (malId, number) =>
      `${CacheKeyPrefix.AnimeEpisode}:v${CACHE_VERSIONS.animeEpisode}:${malId}:${number}`,
    ttl: CacheTtl.Long,
  }),
}
