/**
 * Search showcase page loaders: catalog page, header, results, pagination, empty state.
 *
 * @module domains/search/__tests__/showcase/loaders-page-form
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  loadCatalog: vi.fn(),
  loadAll: vi.fn(),
  resolve: vi.fn(),
  listGenres: vi.fn(),
  listDemographics: vi.fn(),
  countFilterOptions: vi.fn(),
  trending: vi.fn(),
  splitResults: vi.fn(),
}))
vi.mock('@search/services/search-page', () => ({
  searchPageService: { loadCatalog: m.loadCatalog, loadAll: m.loadAll },
}))
vi.mock('@search/services/search-facets', () => ({
  searchFacetsService: {
    resolve: m.resolve,
    listGenres: m.listGenres,
    listDemographics: m.listDemographics,
  },
  countFilterOptions: m.countFilterOptions,
}))
vi.mock('@search/services/search-trending', () => ({
  searchTrendingService: { list: m.trending },
}))
vi.mock('@search/components/search-results', () => ({
  splitResults: m.splitResults,
}))

const loaders = await import('@search/showcase/loaders')
const { SEARCH_PAGE_SIZE } = await import('@search/constants')

const okPage = (total: number) => ({
  ok: true,
  result: { total },
  labels: {},
})

beforeEach(() => vi.resetAllMocks())

describe('loadCatalogPage', () => {
  it('returns a successful non-empty page', async () => {
    m.loadCatalog.mockResolvedValue(okPage(5))
    await expect(loaders.loadCatalogPage()).resolves.toMatchObject({ ok: true })
    expect(m.loadCatalog).toHaveBeenCalledWith(loaders.showcaseCatalogState)
  })

  it('hides failed and empty pages', async () => {
    m.loadCatalog.mockResolvedValueOnce({ ok: false })
    await expect(loaders.loadCatalogPage()).resolves.toBeUndefined()
    m.loadCatalog.mockResolvedValueOnce(okPage(0))
    await expect(loaders.loadCatalogPage()).resolves.toBeUndefined()
  })
})

describe('page loaders', () => {
  it('loadHeader describes the page', async () => {
    m.loadCatalog.mockResolvedValue(okPage(3))
    const header = await loaders.loadHeader()
    expect(header?.eyebrow).toMatch(/^Search \//)
    expect(header?.heading).toBeTruthy()
  })

  it('loadHeader, loadResults, pagination and toolbar are empty without a page', async () => {
    m.loadCatalog.mockResolvedValue({ ok: false })
    expect(await loaders.loadHeader()).toBeUndefined()
    expect(await loaders.loadResults()).toBeUndefined()
    expect(await loaders.loadPagination()).toBeUndefined()
    expect(await loaders.loadToolbar()).toBeUndefined()
  })

  it('loadResults lists the split sections when any has items', async () => {
    m.loadCatalog.mockResolvedValue(okPage(3))
    m.splitResults.mockReturnValue({ anime: [1], characters: [], rows: [2] })
    const results = await loaders.loadResults()
    expect(results).toMatchObject({ anime: [1], rows: [2], canList: true })
  })

  it('loadResults is empty when the split has nothing', async () => {
    m.loadCatalog.mockResolvedValue(okPage(3))
    m.splitResults.mockReturnValue({ anime: [], characters: [], rows: [] })
    expect(await loaders.loadResults()).toBeUndefined()
  })

  it('loadPagination rounds the page count up, at least one', async () => {
    m.loadCatalog.mockResolvedValue(okPage(SEARCH_PAGE_SIZE * 2 + 1))
    expect(await loaders.loadPagination()).toMatchObject({
      pageCount: 3,
      total: SEARCH_PAGE_SIZE * 2 + 1,
      pageSize: SEARCH_PAGE_SIZE,
    })
    m.loadCatalog.mockResolvedValue(okPage(1))
    expect((await loaders.loadPagination())?.pageCount).toBe(1)
  })

  it('loadToolbar exposes the total and the view toggle', async () => {
    m.loadCatalog.mockResolvedValue(okPage(9))
    expect(await loaders.loadToolbar()).toMatchObject({
      total: 9,
      canToggleView: true,
    })
  })

  it('loadEmpty counts the active filters, or hides when facets fail', async () => {
    m.resolve.mockResolvedValueOnce({ ok: true, filters: {} })
    expect(await loaders.loadEmpty()).toMatchObject({
      filterCount: expect.any(Number),
    })
    m.resolve.mockResolvedValueOnce({ ok: false })
    expect(await loaders.loadEmpty()).toBeUndefined()
  })
})
