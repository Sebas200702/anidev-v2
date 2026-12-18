/**
 * Unit tests for the catalog-wide counts shown beside filter options.
 *
 * @module domains/search/__tests__/services/search-option-counts
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const countTitleFacets = vi.fn()

const cache = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
  withStaleCache: vi.fn(
    async (opts: {
      key: string
      staleKey: string
      getCache: () => Promise<unknown>
      setCache: (key: string, value: unknown) => Promise<unknown>
      setStaleCache: (key: string, value: unknown) => Promise<unknown>
      compute: () => Promise<unknown>
    }) => {
      await opts.getCache()
      const value = await opts.compute()
      await opts.setCache(opts.key, value)
      await opts.setStaleCache(opts.staleKey, value)
      return { value, isStale: false }
    }
  ),
}))
vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: cache.cacheGet,
  cacheSet: cache.cacheSet,
}))
vi.mock('@lib/cache/cache-store', () => ({
  withStaleCache: cache.withStaleCache,
}))
vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))
vi.mock('@search/repositories/search-facets', () => ({
  searchFacetsRepository: { countTitleFacets },
}))

const { countFilterOptions, resetFilterOptionCounts } = await import(
  '@search/services/search-facets/option-counts'
)

describe('countFilterOptions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    resetFilterOptionCounts()
  })

  it('reads each catalog once and serves it from memory after', async () => {
    countTitleFacets.mockResolvedValue({ format: { TV: 8882 } })
    expect(await countFilterOptions('anime')).toEqual({ format: { TV: 8882 } })
    await countFilterOptions('anime')
    expect(countTitleFacets).toHaveBeenCalledTimes(1)
    expect(countTitleFacets).toHaveBeenCalledWith('anime')
  })

  it('has no counts for other catalogs or when the query fails', async () => {
    expect(await countFilterOptions('staff')).toEqual({})
    countTitleFacets.mockRejectedValue(new Error('down'))
    expect(await countFilterOptions('manga')).toEqual({})
  })

  it('shares the counts through the cache for a day', async () => {
    countTitleFacets.mockResolvedValue({ format: { TV: 1 } })
    await countFilterOptions('anime')

    expect(cache.withStaleCache.mock.calls[0][0].key).toBe(
      'search:facet-counts:v1:anime'
    )
    expect(cache.cacheSet).toHaveBeenCalledWith(
      'search:facet-counts:v1:anime',
      { format: { TV: 1 } },
      { ttlSeconds: 86400 }
    )
  })
})
