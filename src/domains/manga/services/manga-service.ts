/**
 * Application services for the printed-media (manga) domain.
 *
 * @module domains/manga/services
 */
import { cacheGet, cacheSet, withStaleCache } from '@lib/cache'
import { CacheTtl } from '@lib/cache/config'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { mangaListCache } from '@manga/cache/manga-list/cache'
import { mapMangaCard } from '@manga/mappers/manga-mapper'
import { mangaListRepository } from '@manga/repositories/manga-list'
import type { MangaCard, MangaFilters, MangaFiltersParams } from '@manga/types'

/**
 * Normalizes the raw query parameters into repository filters.
 *
 * @param params - Raw query parameters (coerced by Zod at the route)
 * @returns Normalized {@link MangaFilters}
 */
export const mapMangaFilters = (params: MangaFiltersParams): MangaFilters => {
  const split = (value?: string): string[] | undefined =>
    value
      ?.split(',')
      .map((v) => v.trim())
      .filter(Boolean)

  return {
    page: params.page,
    limit: params.limit,
    type: split(params.type),
    genre: split(params.genre),
    theme: split(params.theme),
    demographic: split(params.demographic),
    status: split(params.status),
    year: params.year,
    yearFrom: params.yearFrom,
    yearTo: params.yearTo,
    query: params.query,
    scoreMin: params.scoreMin,
    scoreMax: params.scoreMax,
    magazine: params.magazine?.split(',').map(Number),
    sort: params.sort,
    order: params.order,
    // El control parental es fail-closed a `safe` (igual que en anime): la
    // variante se pliega en la clave de caché para que nunca se mezclen.
    parentalVariant: 'safe',
  }
}

const withScope = (
  params: MangaFiltersParams,
  scope: Pick<MangaFilters, 'producerId'>
): MangaFilters => ({ ...mapMangaFilters(params), ...scope })

/**
 * Coordinates repository access, mapping and caching for the printed-media
 * list.
 */
export const mangaListService = {
  /**
   * Loads a filtered, paginated printed-media list with the total count.
   *
   * @param filtersParams - Raw query parameters
   * @param scope - Server-side scope (e.g. `producerId`), folded into the cache key
   * @returns `{ value, isStale }` — `{ list, total }` plus a stale flag
   * @throws {InfraError} On repository or cache failures
   */
  async getMangaList(
    filtersParams: MangaFiltersParams,
    scope: Pick<MangaFilters, 'producerId'> = {}
  ): Promise<StaleResult<{ list: MangaCard[]; total: number }>> {
    const filters = withScope(filtersParams, scope)
    return withStaleCache({
      key: mangaListCache.key(filters),
      staleKey: `${mangaListCache.key(filters)}:stale`,
      getCache: () => mangaListCache.get(filters),
      getStaleCache: (key) =>
        cacheGet<{ list: MangaCard[]; total: number }>(key),
      setCache: (_, value) => mangaListCache.set(filters, value),
      setStaleCache: (key, value) =>
        cacheSet(key, value, { ttlSeconds: CacheTtl.Stale }),
      compute: async () => {
        const [rows, total] = await Promise.all([
          mangaListRepository.getMangaList(filters),
          mangaListRepository.countMangaList(filters),
        ])
        return { list: rows.map(mapMangaCard), total }
      },
    })
  },
  /**
   * Loads a filtered, paginated printed-media list WITHOUT the total count.
   *
   * @remarks
   * For callers that discard `total` (home shelf): skips the
   * `count(distinct ...)` query. Cached under `{listKey}:items` (and
   * `:items:stale`), never under the full `{ list, total }` key. Staleness:
   * {@link CacheTtl.Long} (24 h) — the pool is a popularity ranking of a theme
   * and shelf sampling happens outside the cache; stale copy kept 30 d.
   *
   * @param filtersParams - Raw query parameters
   * @param scope - Server-side scope (e.g. `producerId`), folded into the key
   * @returns `{ value, isStale }` — the `MangaCard[]` page plus a stale flag
   * @throws {InfraError} On repository or cache failures
   */
  async getMangaListItems(
    filtersParams: MangaFiltersParams,
    scope: Pick<MangaFilters, 'producerId'> = {}
  ): Promise<StaleResult<MangaCard[]>> {
    const filters = withScope(filtersParams, scope)
    const key = `${mangaListCache.key(filters)}:items`
    return withStaleCache({
      key,
      staleKey: `${key}:stale`,
      getCache: () => cacheGet<MangaCard[]>(key),
      getStaleCache: (staleKey) => cacheGet<MangaCard[]>(staleKey),
      setCache: (_, value) =>
        cacheSet(key, value, { ttlSeconds: CacheTtl.Long }),
      setStaleCache: (staleKey, value) =>
        cacheSet(staleKey, value, { ttlSeconds: CacheTtl.Stale }),
      compute: async () =>
        (await mangaListRepository.getMangaList(filters)).map(mapMangaCard),
    })
  },
}
