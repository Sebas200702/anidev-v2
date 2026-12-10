/**
 * Application service for paginated music list data.
 *
 * @module domains/music/services/music-list/service
 */
import { cacheGet, cacheSet, withStaleCache } from '@lib/cache'
import { CacheTtl } from '@lib/cache/config'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { musicListCache } from '@music/cache/music-list'
import { mapMusicListToCards } from '@music/mappers/music-card'
import { mapMusicListFilters } from '@music/mappers/music-filters'
import { animeMusicRepository } from '@music/repositories/anime-music'
import { musicListRepository } from '@music/repositories/music-list'
import { musicRelationRepository } from '@music/repositories/music-relation'
import { musicStreamRepository } from '@music/repositories/music-stream'
import type {
  MusicCard,
  MusicListFilters,
  MusicListFiltersParams,
} from '@music/types'
import {
  groupAnimeByMusicId,
  groupArtistsByMusicId,
  groupStreamsByMusicId,
} from './helpers'

/**
 * Coordinates repository access, mapping, and caching for music list pages.
 *
 * @remarks
 * **Pipeline:** `mapMusicListFilters(params)` → `music:list:v3:{JSON}` → list +
 * count repos → one batch query each for the page's artists, store links and
 * first anime → `mapMusicListToCards` → `{ list, total }`
 *
 * **Cache TTL:** {@link CacheTtl.Medium} (3600 s)
 *
 * @see {@link musicListCache}
 */
export const musicListService = {
  /**
   * Loads a filtered, paginated music list with total count.
   *
   * @param filtersParams - Raw query parameters (coerced by Zod at the route)
   * @param scope - Server-side scope (`artistIds`), folded into the cache key
   * @returns `{ value, isStale }` — `{ list: MusicCard[], total: number }`
   * payload plus a stale flag
   *
   * @throws {InfraError} On repository or cache failures
   *
   * @example
   * ```typescript
   * const { value, isStale } = await musicListService.getMusicList({
   *   page: 1, limit: 10, type: 'OP',
   * })
   * ```
   */
  async getMusicList(
    filtersParams: MusicListFiltersParams,
    scope: Pick<MusicListFilters, 'artistIds'> = {}
  ): Promise<StaleResult<{ list: MusicCard[]; total: number }>> {
    const filters: MusicListFilters = {
      ...mapMusicListFilters(filtersParams),
      ...scope,
    }

    return withStaleCache({
      key: musicListCache.key(filters),
      staleKey: `${musicListCache.key(filters)}:stale`,
      getCache: () => musicListCache.get(filters),
      getStaleCache: (key) =>
        cacheGet<{ list: MusicCard[]; total: number }>(key),
      setCache: (_, value) => musicListCache.set(filters, value),
      setStaleCache: (key, value) =>
        cacheSet(key, value, { ttlSeconds: CacheTtl.Stale }),
      compute: async () => {
        const [musicList, total] = await Promise.all([
          musicListRepository.getMusicList(filters),
          musicListRepository.getMusicListCount(filters),
        ])

        if (musicList.length === 0) {
          return { list: [], total }
        }

        const musicIds = musicList.map((m) => m.id)
        const [artists, streams, animeRows] = await Promise.all([
          musicRelationRepository.findArtistsByMusicIds(musicIds),
          musicStreamRepository.findStreamsByMusicIds(musicIds),
          animeMusicRepository.findFirstAnimeByMusicIds(musicIds),
        ])

        const list = mapMusicListToCards({
          musicList,
          artistsByMusicId: groupArtistsByMusicId(artists),
          streamsByMusicId: groupStreamsByMusicId(streams),
          animeByMusicId: groupAnimeByMusicId(animeRows),
        })

        return { list, total }
      },
    })
  },
}
