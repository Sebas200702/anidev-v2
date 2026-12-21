/**
 * Anime staff lists, key `anime:staff:v{N}:{malId}`.
 *
 * @module domains/anime/cache/anime-staff/cache
 * @remarks Long TTL: production credits are stable.
 */
import { defineCache } from '@lib/cache/define-cache'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import type { AnimeStaff } from '@anime/types'

/** Cache of {@link AnimeStaff} arrays. */
export const animeStaffCache = defineCache<AnimeStaff[]>({
  prefix: CacheKeyPrefix.AnimeStaff,
  version: 'animeStaff',
  ttl: CacheTtl.Long,
})
