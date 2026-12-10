/**
 * Application service for paginated anime list data.
 *
 * @module domains/anime/services/anime-list/service
 */
import { cacheGet, cacheSet, withStaleCache } from '@lib/cache'
import { CacheTtl } from '@lib/cache/config'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { animeListCache } from '@anime/cache/anime-list'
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
    const filters: AnimeFilters = {
      ...mapAnimeFilters(filtersParams),
      parentalVariant: 'safe',
    }
    return withStaleCache({
      key: animeListCache.key(filters),
      staleKey: `${animeListCache.key(filters)}:stale`,
      getCache: () => animeListCache.get(filters),
      getStaleCache: (key) =>
        cacheGet<{ list: AnimeCard[]; total: number }>(key),
      setCache: (_, value) => animeListCache.set(filters, value),
      setStaleCache: (key, value) =>
        cacheSet(key, value, { ttlSeconds: CacheTtl.Stale }),
      compute: async () => {
        const [animeList, total] = await Promise.all([
          animeListRepository.getAnimeList(filters),
          animeListRepository.getAnimeListCount(filters),
        ])

        return {
          list: mapAnimeListToCards({
            animeList,
          }),
          total,
        }
      },
    })
  },
}
