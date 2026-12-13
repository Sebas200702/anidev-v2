/**
 * Search showcase form loaders: bar, tabs, filters and chips.
 *
 * @module domains/search/__tests__/showcase/loaders-form
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  loadAll: vi.fn(),
  resolve: vi.fn(),
  listGenres: vi.fn(),
  listDemographics: vi.fn(),
  countFilterOptions: vi.fn(),
  trending: vi.fn(),
}))
vi.mock('@search/services/search-page', () => ({
  searchPageService: { loadAll: m.loadAll },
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

vi.mock('@search/components/search-results', () => ({ splitResults: vi.fn() }))

const form = await import('@search/showcase/loaders-form')

beforeEach(() => vi.resetAllMocks())

describe('form loaders', () => {
  it('loadBar uses the top trending search', async () => {
    m.trending.mockResolvedValue({
      value: [{ type: 'anime', query: 'naruto' }],
    })
    expect(await form.loadBar()).toEqual({
      formId: 'showcase-search',
      type: 'anime',
      q: 'naruto',
    })
  })

  it('loadBar is empty without trending searches', async () => {
    m.trending.mockResolvedValue({ value: [] })
    expect(await form.loadBar()).toBeUndefined()
  })

  it('loadTabs totals the groups and keeps per-type counts', async () => {
    m.loadAll.mockResolvedValue({
      groups: [
        { type: 'anime', total: 4 },
        { type: 'manga', total: 6 },
      ],
    })
    const tabs = await form.loadTabs()
    expect(tabs?.counts).toEqual({ all: 10, anime: 4, manga: 6 })
    expect(tabs?.state).toMatchObject({ type: 'all' })
  })

  it('loadTabs is empty without groups', async () => {
    m.loadAll.mockResolvedValue({ groups: [] })
    expect(await form.loadTabs()).toBeUndefined()
  })

  it('loadFilters bundles the vocabulary when facets and genres exist', async () => {
    m.resolve.mockResolvedValue({ ok: true, filters: {} })
    m.listGenres.mockResolvedValue([{ slug: 'action' }])
    m.listDemographics.mockResolvedValue(['shonen'])
    m.countFilterOptions.mockResolvedValue({ action: 3 })
    const filters = await form.loadFilters()
    expect(filters?.vocabulary).toEqual({
      genres: [{ slug: 'action' }],
      demographics: ['shonen'],
      counts: { action: 3 },
    })
    expect(filters?.formId).toBe('showcase-search')
    expect(m.countFilterOptions).toHaveBeenCalledWith('anime')
  })

  it('loadFilters is empty without genres or facets', async () => {
    m.listDemographics.mockResolvedValue([])
    m.countFilterOptions.mockResolvedValue({})
    m.resolve.mockResolvedValue({ ok: true, filters: {} })
    m.listGenres.mockResolvedValue([])
    expect(await form.loadFilters()).toBeUndefined()
    m.resolve.mockResolvedValue({ ok: false })
    m.listGenres.mockResolvedValue([{ slug: 'a' }])
    expect(await form.loadFilters()).toBeUndefined()
  })

  it('loadChips returns the resolved labels', async () => {
    m.resolve.mockResolvedValueOnce({ ok: true, filters: { genre: [] } })
    expect(await form.loadChips()).toMatchObject({ labels: { genre: [] } })
    m.resolve.mockResolvedValueOnce({ ok: false })
    expect(await form.loadChips()).toBeUndefined()
  })
})
