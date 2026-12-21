/**
 * Unit tests for the search page loader branches: recents, failing catalog
 * counts and genres, and an all page without matches.
 *
 * @module domains/search/__tests__/services/search-page-landing
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { searchPageFactories } from '@search/__tests__/fixtures/search-page-mocks'

const mocks = await vi.hoisted(async () =>
  (
    await import('@search/__tests__/fixtures/search-page-mocks')
  ).createSearchPageMocks()
)
const {
  listPopularGenres,
  fetchCatalogRequest,
  searchAll,
  getPreview,
  listTrending,
  listHistory,
} = mocks
const factories = searchPageFactories(mocks)

vi.mock('@search/services/search-history', () => factories.history())
vi.mock('@search/services/search-trending', () => factories.trending())
vi.mock('@search/services/search-preview', () => factories.preview())
vi.mock('@search/services/catalog-search-all', () => factories.catalogAll())
vi.mock('@search/services/catalog-search', () => factories.catalog())
vi.mock('@search/services/search-facets', () => factories.facets())
vi.mock('@search/services/search-query-stats', () => factories.queryStats())
vi.mock('@utils/logger-util', () => factories.logger())

vi.mock('@search/services/search-page/image-page', () => ({}))
vi.mock('@search/services/search-page/load-page', () => ({}))

const { searchPageService } = await import('@search/services/search-page')
const { getFeaturedResult } = await import('@search/services/search-page')

describe('searchPageService.loadLanding', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lists the recents of a signed-in user, skipping blank queries', async () => {
    listTrending.mockResolvedValue({ value: [{ q: 'frieren' }] })
    listHistory.mockResolvedValue([
      { scope: 'anime', query: 'frieren' },
      { scope: 'all', query: null },
    ])
    listPopularGenres.mockResolvedValue([])
    fetchCatalogRequest.mockResolvedValue({ value: { total: 3 } })

    const view = await searchPageService.loadLanding('user-1')

    expect(listHistory).toHaveBeenCalledWith('user-1', 8)
    expect(view.trending).toEqual([{ q: 'frieren' }])
    expect(view.recents).toEqual([{ scope: 'anime', query: 'frieren' }])
  })

  it('keeps every part empty when its source fails', async () => {
    listTrending.mockRejectedValue(new Error('down'))
    listHistory.mockRejectedValue(new Error('down'))
    listPopularGenres.mockRejectedValue(new Error('down'))
    fetchCatalogRequest.mockRejectedValue(new Error('down'))

    const view = await searchPageService.loadLanding('user-1')

    expect(view.recents).toEqual([])
    expect(view.genres).toEqual([])
    expect(view.counts.length).toBeGreaterThan(0)
    expect(view.counts.every(({ total }) => total === null)).toBe(true)
  })
})

describe('searchPageService.loadAll', () => {
  it('has no top result when no catalog matched', async () => {
    searchAll.mockResolvedValue({
      value: [{ type: 'anime', list: [], total: 0, error: false }],
      isStale: true,
    })

    const view = await searchPageService.loadAll('zzz')

    expect(view).toMatchObject({ isStale: true, featured: undefined })
    expect(getPreview).not.toHaveBeenCalled()
  })
})

describe('getFeaturedResult', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns undefined for an empty list', async () => {
    await expect(getFeaturedResult('anime', [])).resolves.toBeUndefined()
  })

  it('skips the preview when the card has no usable id', async () => {
    const card = { malId: 0, title: 'Broken' }

    await expect(getFeaturedResult('anime', [card])).resolves.toEqual({
      type: 'anime',
      card,
    })
    expect(getPreview).not.toHaveBeenCalled()
  })
})
