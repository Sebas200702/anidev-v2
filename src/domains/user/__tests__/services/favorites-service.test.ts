import { beforeEach, expect, it, vi } from 'vitest'

const getAnimeListItems = vi.hoisted(() => vi.fn())
const getMangaListItems = vi.hoisted(() => vi.fn())
const getMusicListItems = vi.hoisted(() => vi.fn())
const getMusic = vi.hoisted(() => vi.fn())

vi.mock('@anime/services/anime-list', () => ({
  animeListService: { getAnimeListItems },
}))
vi.mock('@manga/services/manga-list/service', () => ({
  mangaListService: { getMangaListItems },
}))
vi.mock('@music/services/music-list', () => ({
  musicListService: { getMusicListItems },
}))
vi.mock('@music/services/music-list/helpers', () => ({
  groupAnimeByMusicId: () => new Map(),
  groupArtistsByMusicId: () => new Map(),
}))
vi.mock('@music/repositories/anime-music', () => ({
  animeMusicRepository: { findFirstAnimeByMusicIds: async () => [] },
}))
vi.mock('@music/repositories/music-relation', () => ({
  musicRelationRepository: { findArtistsByMusicIds: async () => [] },
}))
vi.mock('@anime/mappers/anime-card', () => ({
  mapAnimeListToCards: ({ animeList }: { animeList: unknown[] }) => animeList,
}))
vi.mock('@manga/mappers/manga/mapper', () => ({
  mapMangaCard: (card: unknown) => card,
}))
vi.mock('@music/mappers/music-card', () => ({
  mapMusicListToCards: ({ musicList }: { musicList: unknown[] }) => musicList,
}))

const card = (malId: number) => ({
  malId,
  id: malId,
  title: `Title ${malId}`,
  imageUrl: '/a.webp',
  coverUrl: '/a.webp',
  artists: [],
})
vi.mock('@user/repositories/favorites', () => ({
  favoritesRepository: {
    getAnime: async () => [card(1), card(2)],
    getManga: async () => [card(3)],
    getMusic,
  },
}))

const { favoritesService } = await import('@user/services/favorites')

beforeEach(() => {
  vi.clearAllMocks()
  getMusic.mockResolvedValue([card(4)])
  getAnimeListItems.mockResolvedValue({ value: [card(1)] })
  getMangaListItems.mockResolvedValue({ value: [card(3)] })
  getMusicListItems.mockResolvedValue({ value: [card(4)] })
})

it('keeps the picked order and drops titles that are gone', async () => {
  const { anime, manga, music } = await favoritesService.getFavorites({
    anime: [2, 99, 1],
    manga: [3],
    music: [4],
  })
  expect([...anime, ...manga, ...music].map(({ key }) => key)).toEqual([
    'anime:2',
    'anime:1',
    'manga:3',
    'music:4',
  ])
})

it('asks for no songs when none is picked', async () => {
  await favoritesService.getFavorites({ anime: [], manga: [], music: [] })
  expect(getMusic).not.toHaveBeenCalled()
})

it('adds shelves of the liked genres and survives a failed one', async () => {
  getAnimeListItems
    .mockResolvedValueOnce({ value: [card(1)] })
    .mockResolvedValueOnce({ value: [card(1), card(5)] })
  getMangaListItems.mockRejectedValueOnce(new Error('down'))
  const { anime, manga } = await favoritesService.getSuggestions(['Drama'])
  expect(anime.map(({ items }) => items.length)).toEqual([1, 1])
  expect(manga.map(({ title }) => title)).toEqual(['Drama'])
})
