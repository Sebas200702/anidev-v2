/**
 * Anime detail page payloads, key `anime:details:v{N}:{malId}`.
 *
 * @module domains/anime/cache/anime/cache
 * @remarks Medium TTL: scores and status should refresh within an hour.
 */
import { defineCache } from '@lib/cache/define-cache'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import type { AnimeDetails } from '@anime/types'

/** Cache of {@link AnimeDetails} (the version is part of the prefix). */
export const animeDetailsCache = defineCache<AnimeDetails>({
  prefix: CacheKeyPrefix.AnimeDetails,
  ttl: CacheTtl.Medium,
})
