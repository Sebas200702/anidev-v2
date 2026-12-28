/**
 * Tests for the data of the product landing.
 *
 * @module domains/search/__tests__/services/welcome-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@config', () => ({ config: { baseUrl: 'https://anidev.app' } }))
vi.mock('@search/services/welcome/cache', () => ({
  welcomeCache: {
    wrap: (_id: string, compute: () => Promise<unknown>) => compute(),
  },
}))

const m = vi.hoisted(() => ({
  list: vi.fn(),
  mangas: vi.fn(),
  themes: vi.fn(),
  artists: vi.fn(),
  music: vi.fn(),
  week: vi.fn(),
  news: vi.fn(),
}))
vi.mock('@anime/services/anime-list', () => ({
  animeListService: { getAnimeListItems: m.list },
}))
vi.mock('@search/repositories/welcome/repository', () => ({
  welcomeRepository: { findSourceMangas: m.mangas, findThemes: m.themes },
}))
vi.mock('@music/repositories/music-relation', () => ({
  musicRelationRepository: { findArtistsByMusicIds: m.artists },
}))
vi.mock('@anime/services/calendar', () => ({
  calendarService: { getWeek: m.week },
}))
vi.mock('@music/services/music-landing', () => ({
  musicLandingService: { getLanding: m.music },
}))
vi.mock('@news/services/news-pages', () => ({
  newsPageService: { getLatest: m.news },
}))

import { toCast } from '@search/components/welcome/cast'
import { welcomeService } from '@search/services/welcome'

const ids = Array.from({ length: 12 }, (_, index) => index + 1)
const card = (malId: number) => ({
  malId,
  title: `Anime ${malId}`,
  year: 2019,
  episodes: 26,
  imageUrl: `/media/anime/${malId}/poster/large`,
})
const request = {
  season: 'fall',
  year: 2026,
  now: Date.parse('2026-12-30T03:00:00Z'),
}
/** A repeatable uniform source. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return (seed - 1) / 2147483646
}

beforeEach(() => {
  vi.clearAllMocks()
  m.list.mockResolvedValue({ value: ids.map(card) })
  m.mangas.mockImplementation(async (animeIds: number[]) =>
    animeIds
      .filter((id) => id !== 2)
      .map((id) => ({
        animeId: id,
        malId: id + 100,
        title: `Manga ${id}`,
        volumes: 23,
        year: 2016,
      }))
  )
  m.themes.mockImplementation(async (animeIds: number[]) =>
    animeIds
      .filter((id) => id !== 3)
      .map((id) => ({
        animeId: id,
        id: id * 10,
        title: `Song ${id}`,
        type: 'OP',
        sequence: 1,
        episodes: null,
      }))
  )
  m.artists.mockImplementation(async (ids: number[]) =>
    ids.map((musicId) => ({ musicId, name: 'LiSA', malId: null }))
  )
  m.music.mockResolvedValue({ openings: [], endings: [], season: [] })
  m.week.mockResolvedValue([])
  m.news.mockResolvedValue([])
})

describe('welcomeService.getPage', () => {
  it('reads the works in one lookup each, whatever their number', async () => {
    await welcomeService.getPage(request, seeded(7))
    expect(m.mangas).toHaveBeenCalledTimes(1)
    expect(m.themes).toHaveBeenCalledTimes(1)
    expect(m.artists).toHaveBeenCalledTimes(1)
  })

  it('builds the pool once for renders that miss together', async () => {
    await Promise.all([
      welcomeService.getPage(request, seeded(1)),
      welcomeService.getPage(request, seeded(2)),
    ])
    expect(m.list).toHaveBeenCalledTimes(1)
  })

  it('keeps only works with both a manga and a song', async () => {
    const { works } = await welcomeService.getPage(request, seeded(7))
    const found = works.map((work) => work.anime.malId)
    expect(found.length).toBeGreaterThan(0)
    expect(found).not.toContain(2)
    expect(found).not.toContain(3)
    expect(works[0]).toMatchObject({
      manga: { volumes: 23, year: 2016 },
      songs: [{ artist: 'LiSA' }],
    })
  })

  it('draws the works in another order on another rebuild', async () => {
    const first = await welcomeService.getPage(request, seeded(1))
    const second = await welcomeService.getPage(request, seeded(99))
    expect(first.works.map((work) => work.anime.malId)).not.toEqual(
      second.works.map((work) => work.anime.malId)
    )
  })

  it('draws other manga covers on another rebuild, none twice', async () => {
    const covers = async (seed: number) => {
      const { works } = await welcomeService.getPage(request, seeded(seed))
      const cast = toCast(works)
      return [...(cast?.readCovers ?? []), ...(cast?.languageCovers ?? [])].map(
        ({ coverUrl }) => coverUrl
      )
    }
    const first = await covers(1)
    expect(first.length).toBeGreaterThan(5)
    expect(new Set(first).size).toBe(first.length)
    expect(await covers(99)).not.toEqual(first)
  })

  it('leaves a failed part empty and keeps the rest', async () => {
    m.week.mockRejectedValue(new Error('down'))
    m.music.mockRejectedValue(new Error('down'))
    const page = await welcomeService.getPage(request, seeded(7))
    expect(page.week).toEqual([])
    expect(page.songs).toEqual([])
    expect(page.works.length).toBeGreaterThan(0)
  })

  it('renders nothing of the catalog when the catalog is down', async () => {
    m.list.mockRejectedValue(new Error('down'))
    const page = await welcomeService.getPage(request, seeded(7))
    expect(page.works).toEqual([])
    expect(page.posters).toEqual([])
  })

  it('gives seven days of the running Japan week, today marked', async () => {
    m.week.mockResolvedValue([
      {
        malId: 5,
        title: 'Anime 5',
        posterUrl: '/p',
        date: '2026-12-30',
        minutes: 570,
      },
    ])
    const { week } = await welcomeService.getPage(request, seeded(7))
    expect(m.week).toHaveBeenCalledWith('2026-12-28')
    expect(week.map((day) => day.day)).toEqual([28, 29, 30, 31, 1, 2, 3])
    expect(week[2]).toMatchObject({
      isToday: true,
      slots: [
        {
          time: '09:30',
          at: Date.parse('2026-12-30T09:30:00+09:00'),
          title: 'Anime 5',
        },
      ],
    })
  })
})
