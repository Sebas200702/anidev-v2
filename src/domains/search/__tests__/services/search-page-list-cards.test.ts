/**
 * The landing reads cards without totals: list-only services and repositories.
 *
 * @module domains/search/__tests__/services/search-page-list-cards
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  anime: vi.fn(),
  manga: vi.fn(),
  music: vi.fn(),
  characters: vi.fn(),
  artists: vi.fn(),
  staff: vi.fn(),
  studios: vi.fn(),
  magazines: vi.fn(),
}))

vi.mock('@anime/services/anime-list', () => ({
  animeListService: { getAnimeListItems: mocks.anime },
}))
vi.mock('@manga/services/manga-list', () => ({
  mangaListService: { getMangaListItems: mocks.manga },
}))
vi.mock('@music/services/music-list', () => ({
  musicListService: { getMusicListItems: mocks.music },
}))
vi.mock('@people/repositories/character-search', () => ({
  characterSearchRepository: { search: mocks.characters },
}))
vi.mock('@music/repositories/artist-search', () => ({
  artistSearchRepository: { search: mocks.artists },
}))
vi.mock('@people/repositories/person-search', () => ({
  personSearchRepository: { search: mocks.staff },
}))
vi.mock('@search/repositories/search-producers', () => ({
  searchProducersRepository: {
    getStudios: mocks.studios,
    getMagazines: mocks.magazines,
  },
}))
vi.mock('@search/services/search-producers', () => ({
  normalizeMagazineQuery: <T>(query: T) => query,
  normalizeStudioQuery: <T>(query: T) => query,
}))
vi.mock('@people/mappers/character', () => ({
  mapCharacterCard: (r: string) => r,
}))
vi.mock('@people/mappers/person', () => ({ mapPersonCard: (r: string) => r }))
vi.mock('@music/mappers/artist-card', () => ({
  mapArtistCard: (r: string) => r,
}))
vi.mock('@search/mappers/studio-card', () => ({
  mapStudioCard: (r: string) => r,
}))
vi.mock('@search/mappers/magazine-card', () => ({
  mapMagazineCard: (r: string) => r,
}))

const { listCards } = await import('@search/services/search-page/list-cards')

const params = { page: 1, limit: 1, query: 'x' }

describe('listCards', () => {
  beforeEach(() => vi.clearAllMocks())

  it('reads anime, manga and music from their list-only services', async () => {
    mocks.anime.mockResolvedValue({ value: ['a'] })
    mocks.manga.mockResolvedValue({ value: ['m'] })
    mocks.music.mockResolvedValue({ value: ['s'] })

    await expect(listCards({ type: 'anime', params })).resolves.toEqual(['a'])
    await expect(listCards({ type: 'manga', params })).resolves.toEqual(['m'])
    await expect(listCards({ type: 'music', params })).resolves.toEqual(['s'])
    expect(mocks.anime).toHaveBeenCalledWith(params)
  })

  it.each(['characters', 'artists', 'staff', 'studios', 'magazines'] as const)(
    'reads %s from its repository',
    async (type) => {
      mocks[type].mockResolvedValue(['row'])
      await expect(listCards({ type, params })).resolves.toEqual(['row'])
      expect(mocks[type]).toHaveBeenCalledWith(expect.objectContaining(params))
    }
  )
})
