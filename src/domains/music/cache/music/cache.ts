/**
 * Music detail payloads, key `music:details:v<N>:{id}`, fresh for {@link CacheTtl.Medium}.
 *
 * @module domains/music/cache/music/cache
 */
import type { MusicDetails } from '@music/types/music-details-types'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'

/** Cache of {@link MusicDetails} per internal music id. */
export const musicCache = defineCache<MusicDetails>({
  prefix: CacheKeyPrefix.MusicDetails,
  ttl: CacheTtl.Medium,
})
