/**
 * Application service for paginated music list data.
 *
 * @module domains/music/services/music-list/service
 */
import type { StaleResult } from '@lib/cache/cache-store-types'
import { musicListCache, musicListItemsCache } from '@music/cache/music-list'
import { mapMusicListFilters } from '@music/mappers/music-filters'
import { musicListRepository } from '@music/repositories/music-list'
import type {
  MusicCard,
  MusicListFilters,
  MusicListFiltersParams,
} from '@music/types'
import { toCards } from './to-cards'

const withScope = (
  params: MusicListFiltersParams,
  scope: Pick<MusicListFilters, 'artistIds'>
): MusicListFilters => ({ ...mapMusicListFilters(params), ...scope })

/**
 * Coordinates repository access, mapping, and caching for music list pages.
 *
 * @remarks
 * **Pipeline:** `mapMusicListFilters(params)` → `music:list:v4:{JSON}` → list +
 * count repos → one batch query each for the page's artists, store links and
 * first anime → `mapMusicListToCards` → `{ list, total }`
 *
 * **Cache TTL:** `CacheTtl.Medium` (3600 s)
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

    return musicListCache.wrapStale(filters, async () => {
      const [musicList, total] = await Promise.all([
        musicListRepository.getMusicList(filters),
        musicListRepository.getMusicListCount(filters),
      ])

      return { list: await toCards(musicList), total }
    })
  },
  /**
   * Loads a filtered, paginated music list WITHOUT the total count.
   *
   * @remarks
   * For callers that discard `total` (home shelf): skips the count query.
   * Cached under `{listKey}:items` (and `:items:stale`), never under the full
   * `{ list, total }` key. Staleness: `CacheTtl.Long` (24 h) — the pool is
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
    return musicListItemsCache.wrapStale(filters, async () =>
      toCards(await musicListRepository.getMusicList(filters))
    )
  },
}
