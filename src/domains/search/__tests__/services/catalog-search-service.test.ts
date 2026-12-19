/**
 * Tests for {@link catalogSearchService}.
 *
 * @module domains/search/__tests__/services/catalog-search-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const {
  getAnimeList,
  getMangaList,
  getMusicList,
  searchCharacters,
  searchPeople,
  getProducers,
  getMagazines,
  searchArtists,
} = vi.hoisted(() => ({
  getAnimeList: vi.fn(),
  getMangaList: vi.fn(),
  getMusicList: vi.fn(),
  searchCharacters: vi.fn(),
  searchPeople: vi.fn(),
  getProducers: vi.fn(),
  getMagazines: vi.fn(),
  searchArtists: vi.fn(),
}))
vi.mock('@anime/services/anime-list', () => ({
  animeListService: { getAnimeList },
}))
vi.mock('@manga/services/manga-list/service', () => ({
  mangaListService: { getMangaList },
}))
vi.mock('@music/services/music-list', () => ({
  musicListService: { getMusicList },
}))
vi.mock('@people/services/character', () => ({
  characterService: { search: searchCharacters },
}))
vi.mock('@people/services/person', () => ({
  personService: { search: searchPeople },
}))
vi.mock('@search/services/search-producers', () => ({
  searchProducersService: {
    searchStudios: getProducers,
    searchMagazines: getMagazines,
  },
}))
vi.mock('@music/services/artist-search', () => ({
  artistSearchService: { search: searchArtists },
}))

const { enrichCatalogPage } = vi.hoisted(() => ({
  enrichCatalogPage: vi.fn(),
}))
vi.mock('@search/services/catalog-search/enrich', () => ({
  enrichCatalogPage,
}))

const { catalogSearchService } = await import('@search/services/catalog-search')

describe('catalogSearchService.search', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const page = { value: { list: [], total: 0 }, isStale: false }
    getAnimeList.mockResolvedValue(page)
    getMangaList.mockResolvedValue(page)
    getMusicList.mockResolvedValue(page)
    searchCharacters.mockResolvedValue(page)
    searchPeople.mockResolvedValue(page)
    getProducers.mockResolvedValue(page)
    getMagazines.mockResolvedValue(page)
    searchArtists.mockResolvedValue(page)
    enrichCatalogPage.mockImplementation(async (value) => value)
  })

  const page = { page: 2, limit: 5 }

  it.each([
    ['manga', 'berserk', getMangaList, { query: 'berserk', ...page }],
    [
      'anime',
      'bebop',
      getAnimeList,
      { query: 'bebop', sort: 'relevance', ...page },
    ],
    ['music', 'tank', getMusicList, { query: 'tank', ...page }],
    ['characters', 'spike', searchCharacters, { query: 'spike', ...page }],
    ['staff', 'kanno', searchPeople, { query: 'kanno', ...page }],
    ['studios', 'bones', getProducers, { query: 'bones', ...page }],
    ['artists', 'yoasobi', searchArtists, { query: 'yoasobi', ...page }],
    ['magazines', 'lala', getMagazines, { query: 'lala', ...page }],
  ] as const)(
    'searches %s through its own service',
    async (type, q, service, args) => {
      const { value } = await catalogSearchService.search({ q, type, ...page })

      expect(service).toHaveBeenCalledWith(args)
      for (const other of [
        getAnimeList,
        getMangaList,
        getMusicList,
        searchCharacters,
        searchPeople,
        getProducers,
        getMagazines,
        searchArtists,
      ]) {
        if (other !== service) expect(other).not.toHaveBeenCalled()
      }
      expect(value.type).toBe(type)
    }
  )

  it('enriches the page and keeps the stale flag', async () => {
    const card = { malId: 1 }
    getMangaList.mockResolvedValue({
      value: { list: [card], total: 1 },
      isStale: true,
    })
    enrichCatalogPage.mockResolvedValue({
      type: 'manga',
      list: [{ ...card, volumes: 15 }],
      total: 1,
    })

    const result = await catalogSearchService.search({
      q: 'frieren',
      type: 'manga',
      ...page,
    })

    expect(enrichCatalogPage).toHaveBeenCalledWith({
      type: 'manga',
      list: [card],
      total: 1,
    })
    expect(result).toEqual({
      value: { type: 'manga', list: [{ malId: 1, volumes: 15 }], total: 1 },
      isStale: true,
    })
  })
})
