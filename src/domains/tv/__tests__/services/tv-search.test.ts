/** Specs of the rails of the TV search. */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { search, anime, manga, music } = vi.hoisted(() => ({
  search: vi.fn(),
  anime: vi.fn(),
  manga: vi.fn(),
  music: vi.fn(),
}))
vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))
vi.mock('@search/services/catalog-search', () => ({
  catalogSearchService: { search },
}))
vi.mock('@anime/services/anime-list', () => ({
  animeListService: { getAnimeList: anime },
}))
vi.mock('@manga/services/manga-list', () => ({
  mangaListService: { getMangaListItems: manga },
}))
vi.mock('@music/services/music-list', () => ({
  musicListService: { getMusicListItems: music },
}))

const { tvSearchService } = await import('@tv/services/tv-search')
const song = { id: 3, title: 'Song', artists: [], isPlayable: true }

beforeEach(() => {
  vi.clearAllMocks()
  anime.mockResolvedValue({ value: { list: [{ malId: 1 }] } })
  manga.mockResolvedValue({ value: [{ malId: 2 }] })
  music.mockResolvedValue({ value: [song] })
  search.mockImplementation(async ({ type }) => ({
    value: { type, list: [type === 'music' ? song : { malId: 9 }] },
  }))
})
const hrefs = (rails: Awaited<ReturnType<typeof tvSearchService.getRails>>) =>
  rails.map(({ catalog, items }) => [catalog, items.map(({ href }) => href)])

describe('tvSearchService.getRails', () => {
  it('searches anime, manga and music at once', async () => {
    expect(hrefs(await tvSearchService.getRails('seed'))).toEqual([
      ['anime', ['/tv/anime/9']],
      ['manga', ['/tv/manga/9']],
      ['music', ['/tv/music/3']],
    ])
  })

  it('shows what is popular until there is enough to search', async () => {
    expect(hrefs(await tvSearchService.getRails('se'))).toEqual([
      ['anime', ['/tv/anime/1']],
      ['manga', ['/tv/manga/2']],
      ['music', ['/tv/music/3']],
    ])
    expect(search).not.toHaveBeenCalled()
  })

  it('keeps the other catalogs when one fails', async () => {
    search.mockRejectedValueOnce(new Error('db'))
    const rails = await tvSearchService.getRails('seed')
    expect(rails.map(({ items }) => items.length)).toEqual([0, 1, 1])
  })
})
