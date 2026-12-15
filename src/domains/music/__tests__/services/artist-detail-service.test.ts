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
  count: vi.fn(),
  findAnimeIds: vi.fn(),
  getScopedBackdropUrl: vi.fn(),
  getRelatedCards: vi.fn(),
  getMusicList: vi.fn(),
  getMusicRows: vi.fn(),
  mapArtistDetail: vi.fn(),
}))

vi.mock('@music/cache/artist-detail', () => ({
  artistDetailCacheKey: (view: string, args: unknown) =>
    `${view}:${JSON.stringify(args)}`,
  withArtistDetailCache: async (
    _key: string,
    _ttl: number,
    compute: () => Promise<unknown>
  ) => ({ value: await compute(), isStale: false }),
}))
vi.mock('@music/repositories/artist-detail', () => ({
  artistDetailRepository: {
    getArtist: m.getArtist,
    getThemeStats: m.getThemeStats,
    getThemeYears: m.getThemeYears,
  },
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
vi.mock('@music/repositories/music-list', () => ({
  musicListRepository: { getMusicList: m.getMusicRows },
}))
vi.mock('@music/mappers/artist-detail', () => ({
  mapArtistDetail: m.mapArtistDetail,
}))

const { artistDetailService } = await import('@music/services/artist-detail')

beforeEach(() => vi.resetAllMocks())

describe('artistDetailService.getDetail', () => {
  it('maps the artist with its stats, years, anime total and backdrop', async () => {
    const artist = { id: 7 }
    m.getArtist.mockResolvedValue(artist)
    m.getThemeStats.mockResolvedValue('stats')
    m.getThemeYears.mockResolvedValue('years')
    m.count.mockResolvedValue(12)
    m.getScopedBackdropUrl.mockResolvedValue('https://img/bg.jpg')
    m.mapArtistDetail.mockReturnValue({ mapped: true })

    const result = await artistDetailService.getDetail(7)

    expect(result).toEqual({ value: { mapped: true }, isStale: false })
    expect(m.mapArtistDetail).toHaveBeenCalledWith({
      artist,
      stats: 'stats',
      years: 'years',
      animeTotal: 12,
      backdropUrl: 'https://img/bg.jpg',
    })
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

describe('artistDetailService.getSongLinks', () => {
  it('reads only ids and titles: no count and no card enrichment', async () => {
    m.getMusicRows.mockResolvedValue([
      { id: 9, title: 'Idol', type: 'OP' },
      { id: 4, title: null, type: 'ED' },
    ])
    const { value } = await artistDetailService.getSongLinks(3, 9)
    expect(value).toEqual([
      { id: 9, title: 'Idol' },
      { id: 4, title: '' },
    ])
    expect(m.getMusicRows).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 1,
        limit: 9,
        sort: 'popularity',
        artistIds: [3],
      })
    )
    expect(m.getMusicList).not.toHaveBeenCalled()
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
