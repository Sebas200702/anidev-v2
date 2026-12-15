/**
 * Search of every catalog at once, for the quick-search All tab.
 *
 * @module domains/search/services/catalog-search-all/service
 */
import { cacheGet, cacheSet, withStaleCache } from '@lib/cache'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { stableStringify } from '@lib/cache/stable-stringify'
import { PEOPLE_SEARCH_MIN_LENGTH } from '@people/constants'
import {
  CATALOG_SEARCH_API_TYPES,
  CATALOG_SEARCH_PEOPLE_TYPES,
  SEARCH_ALL_CONCURRENCY,
} from '@search/constants'
import {
  type CatalogSearchAllEntry,
  type CatalogSearchAllGroup,
  type CatalogSearchAllQuery,
  catalogSearchAllResultSchema,
} from '@search/schemas/catalog-search-all-schema'
import { catalogSearchService } from '@search/services/catalog-search'
import { logger } from '@utils/logger-util'
import { settleWithConcurrency } from './helpers'
import { searchPlaylistsGroup } from './playlists'

type CatalogType = (typeof CATALOG_SEARCH_API_TYPES)[number]
type Searched = { group: CatalogSearchAllGroup; isStale: boolean }

const cacheKey = (query: CatalogSearchAllQuery) =>
  `${CacheKeyPrefix.SearchAll}:${stableStringify(query)}`

/** Any section flagged `error` (a partial answer). */
const hasFailedGroup = (groups: { error: boolean }[]) =>
  groups.some(({ error }) => error)

/** A catalog that answered with no hits. */
const buildEmptyGroup = (type: CatalogType) =>
  ({ type, list: [], total: 0, error: false }) as CatalogSearchAllGroup

/** A catalog whose search failed (the other sections still render). */
const buildFailedGroup = (type: CatalogType) =>
  ({ type, list: [], total: 0, error: true }) as CatalogSearchAllGroup

/** People catalogs need a longer query; below it they are simply empty. */
const isSearchable = (type: CatalogType, q: string) =>
  q.length >= PEOPLE_SEARCH_MIN_LENGTH ||
  !(CATALOG_SEARCH_PEOPLE_TYPES as readonly string[]).includes(type)

/** First page of one catalog through its own cached service. */
const searchCatalog = async (
  type: CatalogType,
  { q, limit }: CatalogSearchAllQuery
): Promise<Searched> => {
  if (!isSearchable(type, q)) {
    return { group: buildEmptyGroup(type), isStale: false }
  }
  const { value, isStale } = await catalogSearchService.search({
    q,
    type,
    page: 1,
    limit,
  })
  return {
    group: { ...value, error: false } as CatalogSearchAllGroup,
    isStale,
  }
}

/** Runs every catalog; a failed one becomes an empty `error` group. */
const searchEveryCatalog = async (
  query: CatalogSearchAllQuery
): Promise<Searched[]> => {
  const settled = await settleWithConcurrency(
    CATALOG_SEARCH_API_TYPES,
    SEARCH_ALL_CONCURRENCY,
    (type) => searchCatalog(type, query)
  )
  return settled.map((result, index) => {
    if (result.status === 'fulfilled') return result.value
    const type = CATALOG_SEARCH_API_TYPES[index]
    logger.warn({ err: result.reason, type }, 'search all: catalog failed')
    return { group: buildFailedGroup(type), isStale: false }
  })
}

/**
 * Searches anime, manga, music, characters, artists, staff, studios and
 * magazines in one call.
 *
 * @remarks
 * Each catalog goes through {@link catalogSearchService} (its own cache and
 * card enrichment), at most {@link SEARCH_ALL_CONCURRENCY} at a time so one
 * request never takes the whole connection pool. A failing catalog does not
 * fail the answer: it comes back as `{ type, list: [], total: 0, error: true }`
 * and the answer is then not cached. People catalogs (`characters`, `staff`)
 * answer empty for queries shorter than their minimum. The whole answer is
 * cached for {@link CacheTtl.Medium} under {@link CacheKeyPrefix.SearchAll}.
 */
export const catalogSearchAllService = {
  /**
   * Top cards and total of every catalog.
   *
   * @param query - Validated `{ q, limit }`
   * @returns `{ value, isStale }` — one group per catalog, in catalog order;
   * stale when any catalog (or the whole answer) came from a stale copy, or
   * when any catalog failed: `stale` makes the route answer `no-store`, so a
   * partial answer is never edge-cached
   */
  async search(
    query: CatalogSearchAllQuery
  ): Promise<StaleResult<CatalogSearchAllGroup[]>> {
    const key = cacheKey(query)
    let isAnyStale = false
    const { value, isStale } = await withStaleCache<CatalogSearchAllGroup[]>({
      key,
      staleKey: `${key}:stale`,
      getCache: () => cacheGet<CatalogSearchAllGroup[]>(key),
      getStaleCache: (staleKey) => cacheGet<CatalogSearchAllGroup[]>(staleKey),
      setCache: (_, groups) =>
        cacheSet(key, groups, { ttlSeconds: CacheTtl.Medium }),
      setStaleCache: (staleKey, groups) =>
        cacheSet(staleKey, groups, { ttlSeconds: CacheTtl.Stale }),
      shouldCache: (groups) =>
        !isAnyStale && groups.every(({ error }) => !error),
      schema: catalogSearchAllResultSchema,
      compute: async () => {
        const searched = await searchEveryCatalog(query)
        isAnyStale = searched.some((entry) => entry.isStale)
        return searched.map(({ group }) => group)
      },
    })
    return {
      value,
      isStale: isStale || isAnyStale || hasFailedGroup(value),
    }
  },
  /**
   * {@link catalogSearchAllService.search} plus a trailing `playlists`
   * section of published playlists (`GET /api/search/all`).
   *
   * @remarks
   * Additive: the catalog groups are exactly what `search` returns. The
   * playlists section is read live (not cached, see {@link searchPlaylistsGroup})
   * and its failure is flagged `error` without failing the answer (a failed
   * playlists section also marks the answer stale, hence `no-store`).
   */
  async searchWithPlaylists(
    query: CatalogSearchAllQuery
  ): Promise<StaleResult<CatalogSearchAllEntry[]>> {
    const [{ value, isStale }, playlists] = await Promise.all([
      this.search(query),
      searchPlaylistsGroup(query.q, query.limit),
    ])
    return {
      value: [...value, playlists],
      isStale: isStale || playlists.error,
    }
  },
}
