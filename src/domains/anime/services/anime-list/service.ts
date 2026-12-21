/**
 * Application service for paginated anime list data.
 *
 * @module domains/anime/services/anime-list/service
 */
import type { StaleResult } from '@lib/cache/cache-store-types'
import {
  animeListCache,
  animeListItemsCache,
  animeListTotalCache,
} from '@anime/cache/anime-list'
import { mapAnimeListToCards } from '@anime/mappers/anime-card'
import { mapAnimeFilters } from '@anime/mappers/anime-filters'
import { animeListRepository } from '@anime/repositories/anime-list'
import type { AnimeCard, AnimeFilters, AnimeFiltersParams } from '@anime/types'

/**
 * Coordinates repository access, mapping, and caching for anime list pages.
 *
 * @remarks
 * **Pipeline:** `mapAnimeFilters(params)` → `anime:list:v3:{JSON}` → list + count
 * repos → `mapAnimeListToCards` → `{ list, total }`
 *
 * **Cache TTL:** {@link CacheTtl.Medium} (3600 s)
 *
 * @see {@link animeListCache}
 */
/** Fail-closed parental floor shared by the full and list-only paths. */
const toFilters = (filtersParams: AnimeFiltersParams): AnimeFilters => ({
  ...mapAnimeFilters(filtersParams),
  parentalVariant: 'safe',
})

/**
 * Total of a filter set, cached apart from the page so that paging through one
 * search counts once ({@link animeListCache.totalKey}). Stale fallback as the
 * page cache.
 */
const loadTotal = async (filters: AnimeFilters): Promise<number> => {
  const { value } = await animeListTotalCache.wrapStale(filters, () =>
    animeListRepository.getAnimeListCount(filters)
  )
  return value
}

export const animeListService = {
  /**
   * Loads a filtered, paginated anime list with total count.
   *
   * @param filtersParams - Raw query parameters (coerced by Zod at the route)
   * @returns `{ value, isStale }` — `{ list: AnimeCard[], total: number }`
   * payload plus a stale flag
   *
   * @throws {InfraError} On repository or cache failures
   *
   * @example
   * ```typescript
   * const { value, isStale } = await animeListService.getAnimeList({
   *   page: '1', limit: '20', genre: 'Action',
   * })
   * ```
   */
  async getAnimeList(
    filtersParams: AnimeFiltersParams
  ): Promise<StaleResult<{ list: AnimeCard[]; total: number }>> {
    // Parental floor is fail-closed to `safe`: `profile` has no adult opt-in
    // column yet, so `full` is unreachable until that prerequisite lands. The
    // variant is folded into the cache key so variants never mix.
    const filters = toFilters(filtersParams)
    return animeListCache.wrapStale(filters, async () => {
      const [animeList, total] = await Promise.all([
        animeListRepository.getAnimeList(filters),
        loadTotal(filters),
      ])

      return {
        list: mapAnimeListToCards({
          animeList,
        }),
        total,
      }
    })
  },
  /**
   * Loads a filtered, paginated anime list WITHOUT the total count.
   *
   * @remarks
   * For callers that discard `total` (home shelves): skips the
   * `count(distinct ...)` query. Cached under `{listKey}:items` (and
   * `:items:stale`), never under the full `{ list, total }` key. Staleness:
   * {@link CacheTtl.Long} (24 h) — the pool is a popularity ranking of a theme
   * and shelf sampling happens outside the cache; stale copy kept 30 d.
   *
   * @param filtersParams - Raw query parameters (coerced by Zod at the route)
   * @returns `{ value, isStale }` — the `AnimeCard[]` page plus a stale flag
   * @throws {InfraError} On repository or cache failures
   */
  async getAnimeListItems(
    filtersParams: AnimeFiltersParams
  ): Promise<StaleResult<AnimeCard[]>> {
    const filters = toFilters(filtersParams)
    return animeListItemsCache.wrapStale(filters, async () =>
      mapAnimeListToCards({
        animeList: await animeListRepository.getAnimeList(filters),
      })
    )
  },
}
