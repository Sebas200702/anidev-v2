/**
 * Short-lived failure marker for on-demand music source resolves.
 *
 * @module domains/music/cache/music-source-failure/cache
 * @remarks Music-only key, separate from the playback session's `src-fail:*`.
 */
import { cacheGet, cacheSet, CacheTtl } from '@lib/cache'
import { MUSIC_SOURCE_FAILURE_KEY_PREFIX } from '@music/constants'

const buildKey = (musicId: number): string =>
  `${MUSIC_SOURCE_FAILURE_KEY_PREFIX}:${musicId}`

export const musicSourceFailureCache = {
  /** Whether a resolve for this track failed recently. */
  async has(musicId: number): Promise<boolean> {
    return (await cacheGet<true>(buildKey(musicId))) !== null
  },

  /** Marks a failed resolve for {@link CacheTtl.VeryShort} seconds. */
  async mark(musicId: number): Promise<void> {
    await cacheSet(buildKey(musicId), true, {
      ttlSeconds: CacheTtl.VeryShort,
    })
  },
}
