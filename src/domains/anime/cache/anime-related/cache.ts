/**
 * Related-work cards of an anime, key `anime:related:{malId}`.
 *
 * @module domains/anime/cache/anime-related/cache
 * @remarks Medium TTL, same as `anime:full` whose relations decide the ids: both expire together.
 */
import { defineCache } from '@lib/cache/define-cache'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import type { AnimeCard } from '@anime/types'

/** Cache of {@link AnimeCard}s related to an anime. */
export const animeRelatedCache = defineCache<AnimeCard[]>({
  prefix: CacheKeyPrefix.AnimeRelated,
  ttl: CacheTtl.Medium,
})
