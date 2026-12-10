/**
 * Unit tests for the search page loader.
 *
 * @module domains/search/__tests__/services/search-page-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const resolve = vi.fn()
const listPopularGenres = vi.fn()
const searchRequest = vi.fn()
const fetchCatalogRequest = vi.fn()
const searchAll = vi.fn()
const getPreview = vi.fn()
const listTrending = vi.fn()
const listHistory = vi.fn()

vi.mock('@search/services/search-facets', () => ({
  searchFacetsService: { resolve, listPopularGenres },
}))
vi.mock('@search/services/catalog-search', () => ({
  catalogSearchService: { searchRequest },
  fetchCatalogRequest,
}))
vi.mock('@search/services/catalog-search-all', () => ({
  catalogSearchAllService: { search: searchAll },
}))
vi.mock('@search/services/search-preview', () => ({
  searchPreviewService: { getPreview },
}))
vi.mock('@search/services/search-trending', () => ({
  searchTrendingService: { list: listTrending },
}))
vi.mock('@search/services/search-history', () => ({
  searchHistoryService: { list: listHistory },
}))
vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))
vi.mock('@search/services/search-query-stats', () => ({
  searchQueryStatsService: { record: vi.fn(), getRuns: vi.fn() },
}))

const { searchPageService } = await import('@search/services/search-page')

const anime = { malId: 52991, title: 'Frieren', status: 'Finished Airing' }
const state = (over: Record<string, unknown> = {}) => ({
  type: 'anime' as const,
  genre: [],
  status: [],
  format: [],
  page: 1,
  ...over,
})

describe('searchPageService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    resolve.mockResolvedValue({ ok: true, filters: {} })
    searchRequest.mockResolvedValue({
      value: { type: 'anime', list: [anime], total: 1 },
      isStale: false,
    })
    getPreview.mockResolvedValue({ value: { type: 'anime' }, isStale: false })
  })

  it('answers not found for an unknown facet', async () => {
    resolve.mockResolvedValue({ ok: false })
    expect(await searchPageService.loadCatalog(state())).toEqual({ ok: false })
    expect(searchRequest).not.toHaveBeenCalled()
  })

  it('features the first result with its preview on page 1 only', async () => {
    const first = await searchPageService.loadCatalog(state())
    expect(first).toMatchObject({
      ok: true,
      featured: { type: 'anime', card: anime, preview: { type: 'anime' } },
    })
    expect(getPreview).toHaveBeenCalledWith({ type: 'anime', id: 52991 })
    const second = await searchPageService.loadCatalog(state({ page: 2 }))
    expect(second).toMatchObject({ ok: true, featured: undefined })
  })

  it('keeps the top result when its preview fails', async () => {
    getPreview.mockRejectedValue(new Error('down'))
    const view = await searchPageService.loadCatalog(state())
    expect(view).toMatchObject({ featured: { card: anime } })
    expect(view.ok && view.featured?.preview).toBeUndefined()
  })

  it('features the first catalog with matches on the all page', async () => {
    searchAll.mockResolvedValue({
      value: [
        { type: 'anime', list: [], total: 0, error: false },
        {
          type: 'manga',
          list: [{ malId: 1, title: 'X' }],
          total: 1,
          error: false,
        },
      ],
      isStale: false,
    })
    const view = await searchPageService.loadAll('x')
    expect(view.featured).toMatchObject({ type: 'manga' })
  })

  it('renders an empty landing part when its source fails', async () => {
    listTrending.mockRejectedValue(new Error('down'))
    listPopularGenres.mockResolvedValue([{ name: 'Action', count: 5 }])
    fetchCatalogRequest.mockResolvedValue({
      value: { type: 'anime', list: [], total: 30561 },
      isStale: false,
    })
    const view = await searchPageService.loadLanding()
    expect(view.trending).toEqual([])
    expect(view.recents).toEqual([])
    expect(view.genres).toEqual([{ name: 'Action', count: 5 }])
    expect(listPopularGenres).toHaveBeenCalledWith(8)
    expect(view.counts[0]).toEqual({ type: 'anime', total: 30561 })
  })
})
