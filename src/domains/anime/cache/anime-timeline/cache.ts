/**
 * Order-independent timeline payload, key `anime:timeline:v{N}:{malId}`.
 *
 * @module domains/anime/cache/anime-timeline/cache
 * @remarks Long TTL: franchise relations change rarely and the load costs a recursive chain query.
 */
import { defineCache } from '@lib/cache/define-cache'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import type { AnimeTimelineData } from './types'

/** Cache of {@link AnimeTimelineData} (the version is part of the prefix). */
export const animeTimelineCache = defineCache<AnimeTimelineData>({
  prefix: CacheKeyPrefix.AnimeTimeline,
  ttl: CacheTtl.Long,
})
