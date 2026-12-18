/**
 * Catalog-wide counts shown beside the filter options (`TV 8.7K`).
 *
 * @module domains/search/services/search-facets/option-counts
 * @remarks
 * Whole-catalog numbers, not faceted by the current filters: one grouped
 * query per catalog (~94 ms in production), memoized in-process like the
 * vocabularies and shared across instances through the cache.
 *
 * **Key:** `search:facet-counts:v1:{anime|manga}` (no user input).
 * **Staleness:** {@link CacheTtl.Long} (24 h; counts shift only on ingest) with
 * a 30 d last-known-good copy served if the query fails.
 * Best effort — a failure only hides the counts.
 */
import { cacheGet, cacheSet, withStaleCache } from '@lib/cache'
import { CacheTtl } from '@lib/cache/config'
import { SEARCH_GENRE_VOCABULARY_TTL_MS } from '@search/constants'
import {
  searchFacetsRepository,
  type TitleFacetCounts,
} from '@search/repositories/search-facets'
import type { SearchType } from '@search/utils/search-url'
import { logger } from '@utils/logger-util'
import { CACHE_VERSIONS } from '@lib/cache/versions'

const FACET_COUNTS_KEY = `search:facet-counts:v${CACHE_VERSIONS.searchFacetCounts}`

const memo = new Map<string, { counts: TitleFacetCounts; expiresAt: number }>()

/**
 * Option counts of `type`'s filters; `{}` for catalogs without them. With
 * `malIds` (image search, S27) the counts cover only that candidate set:
 * computed per request, neither cached nor memoized.
 */
export const countFilterOptions = async (
  type: SearchType,
  malIds?: readonly number[]
): Promise<TitleFacetCounts> => {
  if (type !== 'anime' && type !== 'manga') return {}
  if (malIds) {
    if (malIds.length === 0) return {}
    try {
      return await searchFacetsRepository.countTitleFacets(type, malIds)
    } catch (error) {
      logger.warn(
        { error, type },
        '[SEARCH_FACETS] candidate counts unavailable'
      )
      return {}
    }
  }
  const cached = memo.get(type)
  if (cached && cached.expiresAt > Date.now()) return cached.counts
  try {
    const key = `${FACET_COUNTS_KEY}:${type}`
    const { value: counts } = await withStaleCache<TitleFacetCounts>({
      key,
      staleKey: `${key}:stale`,
      getCache: () => cacheGet<TitleFacetCounts>(key),
      getStaleCache: (staleKey) => cacheGet<TitleFacetCounts>(staleKey),
      setCache: (_, value) =>
        cacheSet(key, value, { ttlSeconds: CacheTtl.Long }),
      setStaleCache: (staleKey, value) =>
        cacheSet(staleKey, value, { ttlSeconds: CacheTtl.Stale }),
      compute: () => searchFacetsRepository.countTitleFacets(type),
    })
    memo.set(type, {
      counts,
      expiresAt: Date.now() + SEARCH_GENRE_VOCABULARY_TTL_MS,
    })
    return counts
  } catch (error) {
    logger.warn({ error, type }, '[SEARCH_FACETS] option counts unavailable')
    return {}
  }
}

/** Drops the memoized counts (tests). */
export const resetFilterOptionCounts = (): void => memo.clear()
