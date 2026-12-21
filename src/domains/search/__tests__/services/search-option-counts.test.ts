/**
 * Unit tests for the catalog-wide counts shown beside filter options.
 *
 * @module domains/search/__tests__/services/search-option-counts
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const countTitleFacets = vi.fn()

const cache = await vi.hoisted(() =>
  import('@/test-utils/cache-store-mock').then((m) => m.lifecycleCacheStore())
)
vi.mock('@lib/cache/cache-primitives', () => cache.primitives)
vi.mock('@lib/cache/cache-store', () => cache.store)
vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))
vi.mock('@search/repositories/search-facets', () => ({
  searchFacetsRepository: { countTitleFacets },
}))

const { countFilterOptions, resetFilterOptionCounts } = await import(
  '@search/services/search-facets'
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

describe('countFilterOptions restricted to candidates (S27)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    resetFilterOptionCounts()
  })

  it('counts within the ids, never cached nor memoized', async () => {
    countTitleFacets.mockResolvedValue({ format: { TV: 2 } })
    expect(await countFilterOptions('anime', [5, 9])).toEqual({
      format: { TV: 2 },
    })
    await countFilterOptions('anime', [5, 9])
    expect(countTitleFacets).toHaveBeenCalledTimes(2)
    expect(countTitleFacets).toHaveBeenCalledWith('anime', [5, 9])
    expect(cache.withStaleCache).not.toHaveBeenCalled()
  })

  it('hides the counts when the restricted query fails', async () => {
    countTitleFacets.mockRejectedValue(new Error('down'))
    expect(await countFilterOptions('anime', [5])).toEqual({})
  })
})
