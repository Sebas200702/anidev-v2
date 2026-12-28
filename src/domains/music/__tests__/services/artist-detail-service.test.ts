/**
 * Artist page use cases: detail composition, songs and anime pages.
 *
 * @module domains/music/__tests__/services/artist-detail-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', REDIS_URL: 'redis://localhost:6379' },
}))

const m = vi.hoisted(() => ({
  getArtist: vi.fn(),
  getThemeStats: vi.fn(),
  getThemeYears: vi.fn(),
  getLinks: vi.fn(),
  count: vi.fn(),
  findAnimeIds: vi.fn(),
  getScopedBackdropUrl: vi.fn(),
  getKeptId: vi.fn(),
  getRelatedCards: vi.fn(),
  getMusicList: vi.fn(),
  mapArtistDetail: vi.fn(),
  findPictureCredit: vi.fn(),
}))
vi.mock('@media/services/picture-credit', () => ({
  findPictureCredit: m.findPictureCredit,
}))

vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: vi.fn(async () => null),
  cacheSet: vi.fn(async () => undefined),
  cacheDel: vi.fn(async () => undefined),
}))
vi.mock('@music/repositories/artist-detail', () => ({
  artistDetailRepository: {
    getArtist: m.getArtist,
    getThemeStats: m.getThemeStats,
    getThemeYears: m.getThemeYears,
    getLinks: m.getLinks,
  },
}))
vi.mock('@music/repositories/artist-merge', () => ({
  artistMergeRepository: { getKeptId: m.getKeptId },
}))
vi.mock('@music/repositories/artist-anime', () => ({
  artistAnimeRepository: { count: m.count, findAnimeIds: m.findAnimeIds },
}))
vi.mock('@anime/services/anime-backdrop', () => ({
  animeBackdropService: { getScopedBackdropUrl: m.getScopedBackdropUrl },
}))
vi.mock('@anime/services/anime-related', () => ({
  animeRelatedService: { getRelatedCards: m.getRelatedCards },
}))
vi.mock('@music/services/music-list', () => ({
  musicListService: { getMusicList: m.getMusicList },
}))
vi.mock('@music/mappers/artist-detail', () => ({
  mapArtistDetail: m.mapArtistDetail,
}))

vi.mock('@people/repositories/notable-works', () => ({
  notableWorksRepository: { getCreditTitles: vi.fn() },
}))

vi.mock('@music/repositories/artist-facts', () => ({
  artistFactsRepository: {
    getFacts: vi.fn().mockResolvedValue([]),
    getExternalIds: vi.fn().mockResolvedValue([]),
    getMemberships: vi.fn().mockResolvedValue([]),
  },
}))

const { artistDetailService } = await import('@music/services/artist-detail')

beforeEach(async () => {
  vi.resetAllMocks()
  const { artistFactsRepository } = await import(
    '@music/repositories/artist-facts'
  )
  vi.mocked(artistFactsRepository.getFacts).mockResolvedValue([])
  vi.mocked(artistFactsRepository.getExternalIds).mockResolvedValue([])
  vi.mocked(artistFactsRepository.getMemberships).mockResolvedValue([])
  m.mapArtistDetail.mockReturnValue({ facts: {} })
})

describe('artistDetailService.getDetail', () => {
  it('maps the artist with its stats, years, anime total and backdrop', async () => {
    const artist = { id: 7 }
    m.getLinks.mockResolvedValue('links')
    m.getArtist.mockResolvedValue(artist)
    m.getThemeStats.mockResolvedValue('stats')
    m.getThemeYears.mockResolvedValue('years')
    m.count.mockResolvedValue(12)
    m.getScopedBackdropUrl.mockResolvedValue('https://img/bg.jpg')
    m.mapArtistDetail.mockReturnValue({ mapped: true, facts: {} })

    const result = await artistDetailService.getDetail(7)

    expect(result).toEqual({
      value: { mapped: true, facts: {}, awards: [], pictureCredit: null },
      isStale: false,
    })
    expect(m.mapArtistDetail).toHaveBeenCalledWith({
      artist,
      stats: 'stats',
      years: 'years',
      animeTotal: 12,
      backdropUrl: 'https://img/bg.jpg',
      links: 'links',
      facts: [],
      externalIds: [],
      memberships: [],
    })
  })

  it('credits the portrait it shows', async () => {
    const credit = { source: 'x', href: 'https://x.com/a' }
    m.getArtist.mockResolvedValue({ id: 7 })
    m.findPictureCredit.mockResolvedValue(credit)
    m.mapArtistDetail.mockReturnValue({
      facts: {},
      imageUrl: '/media/artist/7/poster',
      websites: [{ href: 'https://x.com/a' }],
      links: [],
    })
    const { value } = await artistDetailService.getDetail(7)
    expect(value.pictureCredit).toEqual(credit)
    expect(m.findPictureCredit).toHaveBeenCalledWith('/media/artist/7/poster', [
      { href: 'https://x.com/a' },
    ])
  })

  it('feeds the backdrop with the first anime of the artist', async () => {
    m.getArtist.mockResolvedValue({ id: 7 })
    m.findAnimeIds.mockResolvedValue([1, 2])
    m.getScopedBackdropUrl.mockImplementation(
      async (scope: string, candidates: () => Promise<number[]>) => {
        expect(scope).toBe('artist:7')
        return candidates()
      }
    )
    await artistDetailService.getDetail(7)
    expect(m.findAnimeIds).toHaveBeenCalledWith(7, {
      page: 1,
      limit: expect.any(Number),
    })
  })

  it('answers for a merged duplicate as the kept artist, one hop', async () => {
    m.getKeptId.mockResolvedValue(9)
    m.getArtist.mockResolvedValue({ id: 9 })

    await artistDetailService.getDetail(7001)

    expect(m.getKeptId).toHaveBeenCalledTimes(1)
    expect(m.getArtist).toHaveBeenCalledWith(9)
    expect(m.getLinks).toHaveBeenCalledWith(9)
  })

  it('throws not found for an unknown artist', async () => {
    m.getArtist.mockResolvedValue(undefined)
    await expect(artistDetailService.getDetail(404)).rejects.toMatchObject({
      code: 'MUSIC_NOT_FOUND',
    })
    expect(m.mapArtistDetail).not.toHaveBeenCalled()
  })
})

describe('artistDetailService.getSongs', () => {
  it('lists the artist themes by popularity', async () => {
    m.getMusicList.mockResolvedValue({ value: { list: [], total: 0 } })
    await artistDetailService.getSongs(3, { page: 2, limit: 10 })
    expect(m.getMusicList).toHaveBeenCalledWith(
      { page: 2, limit: 10, sort: 'popularity' },
      { artistIds: [3] }
    )
  })
})

describe('artistDetailService.getAnime', () => {
  it('returns the cards of the page ids with the total', async () => {
    m.findAnimeIds.mockResolvedValue([5, 6])
    m.count.mockResolvedValue(30)
    m.getRelatedCards.mockResolvedValue([{ malId: 5 }, { malId: 6 }])

    const result = await artistDetailService.getAnime(3, {
      page: 1,
      limit: 2,
    })

    expect(m.findAnimeIds).toHaveBeenCalledWith(3, { page: 1, limit: 2 })
    expect(m.getRelatedCards).toHaveBeenCalledWith([5, 6])
    expect(result.value).toEqual({
      list: [{ malId: 5 }, { malId: 6 }],
      total: 30,
    })
  })
})
