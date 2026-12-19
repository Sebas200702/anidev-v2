/**
 * Music tracks linked to an anime, key `music:anime:v<N>:{animeId}`, fresh for
 * {@link CacheTtl.Medium}.
 *
 * @module domains/music/cache/anime-music/cache
 */
import type { AnimeThemeWithCredits } from '@music/types/music-db-types'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'

/** Cache of an anime's themes with credits, keyed by anime MAL id. */
export const animeMusicCache = defineCache<AnimeThemeWithCredits[]>({
  prefix: CacheKeyPrefix.MusicByAnime,
  version: 'musicByAnime',
  ttl: CacheTtl.Medium,
})
