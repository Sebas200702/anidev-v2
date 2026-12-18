/**
 * Unit tests for the catalog-wide counts shown beside filter options.
 *
 * @module domains/search/__tests__/services/search-option-counts
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const countTitleFacets = vi.fn()

vi.mock('@lib/cache', () =>
  import('@shared/__tests__/helpers/cache-mock').then((m) =>
    m.staleCacheModule()
  )
)
vi.mock('@lib/cache/config', () => ({ CacheTtl: { Stale: 1, Long: 3 } }))
vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))
vi.mock('@search/repositories/search-facets', () => ({
  searchFacetsRepository: { countTitleFacets },
}))

import * as cacheModule from '@lib/cache'
import { asStaleCacheMock } from '@shared/__tests__/helpers/cache-mock'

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

  it('shares the counts through the cache for CacheTtl.Long', async () => {
    countTitleFacets.mockResolvedValue({ format: { TV: 1 } })
    await countFilterOptions('anime')

    const cache = asStaleCacheMock(cacheModule)
    expect(cache.withStaleCache.mock.calls[0][0].key).toBe(
      'search:facet-counts:v1:anime'
    )
    expect(cache.cacheSet).toHaveBeenCalledWith(
      'search:facet-counts:v1:anime',
      { format: { TV: 1 } },
      { ttlSeconds: 3 }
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
    expect(cacheModule.withStaleCache).not.toHaveBeenCalled()
  })

  it('hides the counts when the restricted query fails', async () => {
    countTitleFacets.mockRejectedValue(new Error('down'))
    expect(await countFilterOptions('anime', [5])).toEqual({})
  })
})
