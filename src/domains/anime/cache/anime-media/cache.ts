/**
 * Full media list of an anime, key `anime:media:v<n>:{malId}`.
 *
 * @module domains/anime/cache/anime-media/cache
 * @remarks One entry per anime serves both the filtered page and the single-asset lookup.
 */
import { defineCache } from '@lib/cache/define-cache'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import type { AnimeMediaItem } from '@anime/types'

/** Cache of {@link AnimeMediaItem} arrays. */
export const animeMediaCache = defineCache<AnimeMediaItem[]>({
  prefix: CacheKeyPrefix.AnimeMedia,
  // It names the pictures: a removed one must drop out within the hour.
  ttl: CacheTtl.Medium,
})
