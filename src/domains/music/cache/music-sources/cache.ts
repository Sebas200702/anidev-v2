/**
 * Short cache of the sources a track resolved on demand.
 *
 * @module domains/music/cache/music-sources/cache
 * @remarks Files are never stored (S4 of `odd/tasks/player-music.md`): every
 * play resolves its AnimeThemes sources through the scraper. Their URLs are
 * stable, so a resolve is kept for {@link CacheTtl.Long} seconds; the page,
 * the `/media` proxy and every range request of the same track share it.
 */
import { cacheGet, cacheSet, CacheTtl } from '@lib/cache'
import { MUSIC_SOURCES_KEY_PREFIX } from '@music/constants'
import type { MusicSource } from '@music/services/music-sources/types'

const buildKey = (musicId: number): string =>
  `${MUSIC_SOURCES_KEY_PREFIX}:${musicId}`

export const musicSourcesCache = {
  /** The cached sources of a track, or `null` when none are cached. */
  async get(musicId: number): Promise<MusicSource[] | null> {
    return await cacheGet<MusicSource[]>(buildKey(musicId))
  },

  /** Keeps a non-empty resolve. */
  async set(musicId: number, sources: MusicSource[]): Promise<void> {
    await cacheSet(buildKey(musicId), sources, { ttlSeconds: CacheTtl.Long })
  },
}
