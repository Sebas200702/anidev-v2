/**
 * Cache of machine-translated lyrics (Dragonfly).
 *
 * @module domains/music/cache/music-lyrics-translation/cache
 */
import { cacheGet, cacheSet, CacheTtl } from '@lib/cache'
import { MUSIC_LYRICS_TRANSLATION_KEY_PREFIX } from '@music/constants'

const buildKey = (key: string): string =>
  `${MUSIC_LYRICS_TRANSLATION_KEY_PREFIX}:${key}`

export const musicLyricsTranslationCache = {
  /** Cached translated lines, `null` on a miss. */
  async get(key: string): Promise<string[] | null> {
    return cacheGet<string[]>(buildKey(key))
  },

  /** Stores the lines for {@link CacheTtl.VeryLong} seconds. */
  async set(key: string, value: string[]): Promise<void> {
    await cacheSet(buildKey(key), value, { ttlSeconds: CacheTtl.VeryLong })
  },
}
