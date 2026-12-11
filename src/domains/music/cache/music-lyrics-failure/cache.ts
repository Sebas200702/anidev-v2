/**
 * Short-lived failure marker for on-demand lyrics resolves.
 *
 * @module domains/music/cache/music-lyrics-failure/cache
 * @remarks Covers both scraper failures and "no lyrics found" answers.
 */
import { cacheGet, cacheSet, CacheTtl } from '@lib/cache'
import { MUSIC_LYRICS_FAILURE_KEY_PREFIX } from '@music/constants'

const buildKey = (musicId: number): string =>
  `${MUSIC_LYRICS_FAILURE_KEY_PREFIX}:${musicId}`

export const musicLyricsFailureCache = {
  /** Whether a lyrics resolve for this track failed recently. */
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
