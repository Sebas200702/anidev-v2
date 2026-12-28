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
  resolve,
  searchRequest,
  listPopularGenres,
  fetchCatalogRequest,
  searchAll,
  getPreview,
  listTrending,
  listHistory,
  listCards,
  trendingArt,
  enrichCatalogPage,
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

vi.mock('@search/services/search-page/list-cards', () => factories.listCards())
vi.mock('@search/services/search-page/trending-art', () =>
  factories.trendingArt()
)
vi.mock('@search/services/search-page/image-page', () => ({}))
vi.mock('@search/services/search-page/load-page', () => ({}))

const { searchPageService } = await import('@search/services/search-page')
const { getFeaturedResult } = await import('@search/services/search-page')

describe('searchPageService.loadLanding', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lists the recents of a signed-in user, skipping blank queries', async () => {
    listTrending.mockResolvedValue({
      value: [{ query: 'frieren', type: 'all', href: '/search/all/frieren' }],
    })
    listCards.mockResolvedValue([])
    trendingArt.mockResolvedValue(undefined)
    enrichCatalogPage.mockResolvedValue({ list: [] })
    listHistory.mockResolvedValue([
      { scope: 'anime', query: 'frieren' },
      { scope: 'all', query: null },
    ])
    listPopularGenres.mockResolvedValue([])
    fetchCatalogRequest.mockResolvedValue({ value: { total: 3 } })

    const view = await searchPageService.loadLanding('user-1')

    expect(listHistory).toHaveBeenCalledWith('user-1', 8)
    expect(view.trending).toMatchObject([{ query: 'frieren' }])
    expect(view.recents).toEqual([{ scope: 'anime', query: 'frieren' }])
  })

  it('loads the shared parts once for concurrent visitors', async () => {
    listTrending.mockResolvedValue({ value: [] })
    listCards.mockResolvedValue([])
    enrichCatalogPage.mockResolvedValue({ list: [] })
    listHistory.mockResolvedValue([])
    listPopularGenres.mockResolvedValue([])
    fetchCatalogRequest.mockResolvedValue({ value: { total: 3 } })

    await Promise.all([
      searchPageService.loadLanding('user-1'),
      searchPageService.loadLanding('user-2'),
    ])

    expect(listTrending).toHaveBeenCalledTimes(1)
    expect(listPopularGenres).toHaveBeenCalledTimes(1)
    expect(listHistory).toHaveBeenCalledTimes(2)
  })

  it('keeps every part empty when its source fails', async () => {
    listTrending.mockRejectedValue(new Error('down'))
    listHistory.mockRejectedValue(new Error('down'))
    listPopularGenres.mockRejectedValue(new Error('down'))
    fetchCatalogRequest.mockRejectedValue(new Error('down'))
    listCards.mockRejectedValue(new Error('down'))

    const view = await searchPageService.loadLanding('user-1')

    expect(view.recents).toEqual([])
    expect(view.genres).toEqual([])
    expect(view.topAnime).toEqual([])
    expect(view.counts.every(({ art }) => art.length === 0)).toBe(true)
    expect(view.counts.length).toBeGreaterThan(0)
    expect(view.counts.every(({ total }) => total === null)).toBe(true)
  })
})

describe('searchPageService.loadLanding artwork', () => {
  beforeEach(() => vi.clearAllMocks())

  it('takes each image from the catalog it shows', async () => {
    listTrending.mockResolvedValue({
      value: [{ query: 'frieren', type: 'all', href: '/search/all/frieren' }],
    })
    listPopularGenres.mockResolvedValue([
      { name: 'Action', count: 9 },
      { name: 'Drama', count: 5 },
    ])
    trendingArt.mockResolvedValue('/a.webp')
    listCards.mockResolvedValue([
      { imageUrl: '/a.webp' },
      { imageUrl: null, coverUrl: '/b' },
    ])
    fetchCatalogRequest.mockResolvedValue({
      value: {
        total: 2,
        list: [{ imageUrl: '/a.webp' }, { imageUrl: null, coverUrl: '/b' }],
      },
    })
    enrichCatalogPage.mockResolvedValue({ list: [{ malId: 1 }] })

    const view = await searchPageService.loadLanding()

    expect(view.trending[0]?.imageUrl).toBe('/a.webp')
    expect(view.counts[0]?.art).toEqual(['/a.webp', '/b'])
    // Two genres never repeat one poster while another is available.
    expect(view.genres.map((genre) => genre.imageUrl)).toEqual([
      '/a.webp',
      '/b',
    ])
    expect(view.topAnime).toEqual([{ malId: 1 }])
    // Only the eight catalog tiles need a total.
    expect(fetchCatalogRequest).toHaveBeenCalledTimes(8)
    expect(searchRequest).not.toHaveBeenCalled()
    expect(resolve).not.toHaveBeenCalled()
    expect(listCards).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'anime',
        params: expect.objectContaining({ genre: ['Action'] }),
      })
    )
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
