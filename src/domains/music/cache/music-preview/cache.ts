/**
 * Redis cache of resolved 30 s previews.
 *
 * @module domains/music/cache/music-preview/cache
 * @remarks
 * Previews are never persisted: Deezer URLs expire, so only a short TTL
 * lives here. Failures are cached even shorter to spare the scraper.
 */
import { cacheGet, cacheSet, CacheTtl } from '@lib/cache'
import { MUSIC_PREVIEW_KEY_PREFIX } from '@music/constants'
import type { MusicPreview } from '@music/services/music-preview/types'

const buildKey = (musicId: number): string =>
  `${MUSIC_PREVIEW_KEY_PREFIX}:${musicId}`

export const musicPreviewCache = {
  /** Cached previews, or `undefined` on a miss (an empty list is a hit). */
  async get(musicId: number): Promise<MusicPreview[] | undefined> {
    return (await cacheGet<MusicPreview[]>(buildKey(musicId))) ?? undefined
  },

  /** Caches previews for {@link CacheTtl.Short}, failures for `VeryShort`. */
  async set(
    musicId: number,
    previews: MusicPreview[],
    kind: 'success' | 'failure' = 'success'
  ): Promise<void> {
    await cacheSet(buildKey(musicId), previews, {
      ttlSeconds: kind === 'failure' ? CacheTtl.VeryShort : CacheTtl.Short,
    })
  },
}
