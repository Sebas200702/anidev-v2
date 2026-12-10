/**
 * Unit tests for the catalog-wide counts shown beside filter options.
 *
 * @module domains/search/__tests__/services/search-option-counts
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const countTitleFacets = vi.fn()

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
})
