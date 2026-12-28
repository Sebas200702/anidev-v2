import { beforeEach, describe, expect, it, vi } from 'vitest'
import { animeLandingService } from '@anime/services/anime-landing'

const repo = vi.hoisted(() => ({
  findAiring: vi.fn(),
  findGenres: vi.fn(),
  findFormats: vi.fn(),
  findStudios: vi.fn(),
  findSeasonFeature: vi.fn(),
  findPickFacts: vi.fn(),
}))

vi.mock('@anime/services/anime-landing/recent', () => ({
  loadRecentEpisodes: async () => [],
}))
vi.mock('@anime/repositories/anime-landing/repository', () => ({
  animeLandingRepository: repo,
}))
vi.mock('@anime/cache/anime-landing/cache', () => {
  const pass = { wrap: (_: string, load: () => unknown) => load() }
  return { animeLandingCache: pass, animeSeasonFeatureCache: pass }
})

const airing = (malId: number, day: string, time: string) => ({
  malId,
  title: `A${malId}`,
  type: null,
  score: 7,
  broadcastDay: day,
  broadcastTime: time,
})

beforeEach(() => {
  repo.findAiring.mockResolvedValue([])
  repo.findGenres.mockResolvedValue([])
  repo.findFormats.mockResolvedValue([])
  repo.findStudios.mockResolvedValue([])
})

describe('animeLandingService.getLanding', () => {
  it('drops slots without a real day or time instead of inventing one', async () => {
    repo.findAiring.mockResolvedValue([
      airing(1, 'Fridays', '23:00'),
      airing(2, 'Unknown', '23:00'),
      airing(3, 'Mondays', 'Unknown'),
    ])

    const { airing: slots } = await animeLandingService.getLanding()

    expect(slots).toEqual([
      {
        malId: 1,
        title: 'A1',
        type: 'Unknown',
        score: 7,
        day: 5,
        time: '23:00',
        imageUrl: expect.stringContaining('/media/anime/1/poster/small'),
      },
    ])
  })

  it('keeps the drawn order of genres, formats and studios', async () => {
    repo.findGenres.mockResolvedValue([
      { name: 'Comedy', count: 3, artId: null },
      { name: 'Action', count: 2, artId: 20 },
    ])
    repo.findFormats.mockResolvedValue([
      { name: 'Movie', count: 1 },
      { name: 'TV', count: 9 },
    ])
    repo.findStudios.mockResolvedValue([
      { malId: 569, name: 'MAPPA', hasLogo: false },
      { malId: 2, name: 'Kyoto Animation', hasLogo: true },
    ])

    const landing = await animeLandingService.getLanding()

    expect(landing.genres.map((g) => g.name)).toEqual(['Action', 'Comedy'])
    expect(landing.genres[0].artUrl).toContain('/media/anime/20/banner')
    expect(landing.genres[1].artUrl).toBeNull()
    expect(landing.formats.map((f) => f.name)).toEqual(['TV', 'Movie'])
    expect(landing.studios).toEqual([
      {
        malId: 2,
        name: 'Kyoto Animation',
        logoUrl: '/media/studio/2/logo?r=2',
      },
      { malId: 569, name: 'MAPPA', logoUrl: null },
    ])
  })
})

describe('animeLandingService.getSeasonFeature', () => {
  it('asks in lower case and returns null for an empty season', async () => {
    repo.findSeasonFeature.mockResolvedValue(null)

    expect(await animeLandingService.getSeasonFeature('Fall', 2026)).toBeNull()
    expect(repo.findSeasonFeature).toHaveBeenCalledWith('fall', 2026)
  })

  it('gives the feature its banner and weekday', async () => {
    repo.findSeasonFeature.mockResolvedValue({
      malId: 7,
      title: 'Seven',
      type: 'TV',
      episodes: 13,
      broadcastDay: 'Saturdays',
      studio: 'MAPPA',
    })

    const feature = await animeLandingService.getSeasonFeature('Fall', 2026)

    expect(feature?.day).toBe(6)
    expect(feature?.bannerUrl).toContain('/media/anime/7/banner')
  })
})

describe('animeLandingService.getSeasonFeature picks', () => {
  it('carries the genres and synopsis of the best-known titles', async () => {
    const pick = { malId: 3, genres: ['Drama'], synopsis: 'A story.' }
    repo.findSeasonFeature.mockResolvedValue({
      malId: 1,
      title: 'A',
      type: 'TV',
      episodes: 12,
      studio: null,
      broadcastDay: 'Fridays',
    })
    repo.findPickFacts.mockResolvedValue([pick])

    const feature = await animeLandingService.getSeasonFeature('Fall', 2026)

    expect(feature?.picks).toEqual([pick])
    expect(repo.findPickFacts).toHaveBeenCalledWith('fall', 2026, 12)
  })
})
