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

const withScope = (
  params: MusicListFiltersParams,
  scope: Pick<MusicListFilters, 'artistIds'>
): MusicListFilters => ({ ...mapMusicListFilters(params), ...scope })

/** Enriches a page of music rows (artists, streams, first anime) into cards. */
const toCards = async (
  musicList: Awaited<ReturnType<typeof musicListRepository.getMusicList>>
): Promise<MusicCard[]> => {
  if (musicList.length === 0) return []

  const musicIds = musicList.map((m) => m.id)
  const [artists, streams, animeRows] = await Promise.all([
    musicRelationRepository.findArtistsByMusicIds(musicIds),
    musicStreamRepository.findStreamsByMusicIds(musicIds),
    animeMusicRepository.findFirstAnimeByMusicIds(musicIds),
  ])

  return mapMusicListToCards({
    musicList,
    artistsByMusicId: groupArtistsByMusicId(artists),
    streamsByMusicId: groupStreamsByMusicId(streams),
    animeByMusicId: groupAnimeByMusicId(animeRows),
  })
}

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
    const filters = withScope(filtersParams, scope)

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

        return { list: await toCards(musicList), total }
      },
    })
  },
  /**
   * Loads a filtered, paginated music list WITHOUT the total count.
   *
   * @remarks
   * For callers that discard `total` (home shelf): skips the count query.
   * Cached under `{listKey}:items` (and `:items:stale`), never under the full
   * `{ list, total }` key. Staleness: {@link CacheTtl.Long} (24 h) — the pool is
   * a popularity ranking of a theme and shelf sampling happens outside the
   * cache; stale copy kept 30 d.
   *
   * @param filtersParams - Raw query parameters (coerced by Zod at the route)
   * @param scope - Server-side scope (`artistIds`), folded into the cache key
   * @returns `{ value, isStale }` — the `MusicCard[]` page plus a stale flag
   * @throws {InfraError} On repository or cache failures
   */
  async getMusicListItems(
    filtersParams: MusicListFiltersParams,
    scope: Pick<MusicListFilters, 'artistIds'> = {}
  ): Promise<StaleResult<MusicCard[]>> {
    const filters = withScope(filtersParams, scope)
    const key = `${musicListCache.key(filters)}:items`
    return withStaleCache({
      key,
      staleKey: `${key}:stale`,
      getCache: () => cacheGet<MusicCard[]>(key),
      getStaleCache: (staleKey) => cacheGet<MusicCard[]>(staleKey),
      setCache: (_, value) =>
        cacheSet(key, value, { ttlSeconds: CacheTtl.Long }),
      setStaleCache: (staleKey, value) =>
        cacheSet(staleKey, value, { ttlSeconds: CacheTtl.Stale }),
      compute: async () =>
        toCards(await musicListRepository.getMusicList(filters)),
    })
  },
}
