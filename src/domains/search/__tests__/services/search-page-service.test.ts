/**
 * Unit tests for the search page loader.
 *
 * @module domains/search/__tests__/services/search-page-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { searchPageFactories } from '@search/__tests__/fixtures/search-page-mocks'

const mocks = await vi.hoisted(async () =>
  (
    await import('@search/__tests__/fixtures/search-page-mocks')
  ).createSearchPageMocks()
)
const {
  resolve,
  listPopularGenres,
  searchRequest,
  fetchCatalogRequest,
  searchAll,
  getPreview,
  listTrending,
} = mocks
const factories = searchPageFactories(mocks)

vi.mock('@search/services/search-facets', () => factories.facets())
vi.mock('@search/services/catalog-search', () => factories.catalog())
vi.mock('@search/services/catalog-search-all', () => factories.catalogAll())
vi.mock('@search/services/search-preview', () => factories.preview())
vi.mock('@search/services/search-trending', () => factories.trending())
vi.mock('@search/services/search-history', () => factories.history())
vi.mock('@utils/logger-util', () => factories.logger())
vi.mock('@search/services/search-query-stats', () => factories.queryStats())

vi.mock('@search/services/search-page/list-cards', () => factories.listCards())
vi.mock('@search/services/search-page/trending-art', () =>
  factories.trendingArt()
)
vi.mock('@search/services/search-page/image-page', () => ({}))
vi.mock('@search/services/search-page/load-page', () => ({}))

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

  it('validates facets without querying the catalog (short query path)', async () => {
    resolve.mockResolvedValue({ ok: false })
    expect(await searchPageService.hasKnownFacets(state({ q: 'x' }))).toBe(
      false
    )
    resolve.mockResolvedValue({ ok: true, filters: {} })
    expect(await searchPageService.hasKnownFacets(state({ q: 'x' }))).toBe(true)
    expect(searchRequest).not.toHaveBeenCalled()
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
    mocks.listCards.mockResolvedValue([])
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
    expect(view.counts[0]).toMatchObject({ type: 'anime', total: 30561 })
  })
})
