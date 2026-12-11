/**
 * Tests for the "For you" mix builders through {@link forYouService.list}:
 * one rule per kind, the 5-track floor, overlap limit, determinism and the
 * popular fallback. Repositories mocked, no DB.
 *
 * @module domains/user/__tests__/services/for-you-mixes
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))
const m = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
  findPlayStatsByUser: vi.fn(),
  findTasteTrackIds: vi.fn(),
  findTasteProfile: vi.fn(),
  findTracksByAnime: vi.fn(),
  findTracksBySimilarAnime: vi.fn(),
  filterPublicTracks: vi.fn(),
  findSeedNames: vi.fn(),
  findTracksByArtist: vi.fn(),
  findTracksByGenre: vi.fn(),
  findPopularTracks: vi.fn(),
  loadTrackCards: vi.fn(),
}))
vi.mock('@lib/cache', () => ({
  cacheGet: m.cacheGet,
  cacheSet: m.cacheSet,
  CacheTtl: { VeryShort: 300 },
}))
vi.mock('@music/repositories/music-play', () => ({
  musicPlayRepository: { findPlayStatsByUser: m.findPlayStatsByUser },
}))
vi.mock('@music/repositories/for-you', () => ({
  findTasteProfile: m.findTasteProfile,
  findTracksByAnime: m.findTracksByAnime,
  findTracksBySimilarAnime: m.findTracksBySimilarAnime,
  filterPublicTracks: m.filterPublicTracks,
  findSeedNames: m.findSeedNames,
}))
vi.mock('@music/repositories/system-playlist-tracks', () => ({
  systemPlaylistTracksRepository: {
    findTracksByArtist: m.findTracksByArtist,
    findTracksByGenre: m.findTracksByGenre,
    findPopularTracks: m.findPopularTracks,
  },
}))
vi.mock('@user/repositories/playlist', () => ({
  playlistTasteRepository: { findTasteTrackIds: m.findTasteTrackIds },
}))
vi.mock('@user/services/playlist/helpers', () => ({
  loadTrackCards: m.loadTrackCards,
}))
vi.mock('@user/services/playlist', () => ({ playlistService: {} }))

const { forYouService } = await import('@user/services/for-you')

const DAY = 24 * 60 * 60 * 1000
const ago = (days: number) => new Date(Date.now() - days * DAY)
const range = (from: number, count: number) =>
  Array.from({ length: count }, (_, index) => from + index)
const stat = (id: number, total: number, recent: number, days: number) => ({
  id,
  total,
  recent,
  lastPlayedAt: ago(days),
})
const NO_PROFILE = { artistIds: [], animeIds: [], genreIds: [] }

const listed = async () =>
  (await forYouService.list('u1')).mixes.map((mix) => mix.key)
const cachedSet = () => m.cacheSet.mock.calls[0]?.[1].mixes
const idsOf = (key: string) =>
  cachedSet().find((mix: { key: string }) => mix.key === key)?.trackIds

beforeEach(() => {
  vi.clearAllMocks()
  m.cacheGet.mockResolvedValue(null)
  m.findPlayStatsByUser.mockResolvedValue([])
  m.findTasteTrackIds.mockResolvedValue([])
  m.findTasteProfile.mockResolvedValue(NO_PROFILE)
  m.findTracksByAnime.mockResolvedValue([])
  m.findTracksBySimilarAnime.mockResolvedValue([])
  m.findTracksByArtist.mockResolvedValue([])
  m.findTracksByGenre.mockResolvedValue([])
  m.findPopularTracks.mockResolvedValue(range(90, 6))
  m.filterPublicTracks.mockImplementation(async (ids: number[]) => ids)
  m.findSeedNames.mockResolvedValue({
    artist: new Map([[10, 'Artist']]),
    genre: new Map([[30, 'Action']]),
    anime: new Map([[20, 'Anime']]),
  })
  m.loadTrackCards.mockImplementation(async (ids: number[]) =>
    ids.map((id) => ({ id }))
  )
})

describe('for-you mixes', () => {
  it('on-repeat: >=2 plays in the window, most played first, playable only', async () => {
    m.findPlayStatsByUser.mockResolvedValue([
      stat(1, 4, 2, 1),
      stat(2, 9, 5, 2),
      stat(3, 1, 1, 1),
      stat(4, 3, 3, 3),
      stat(5, 2, 2, 4),
      stat(6, 2, 2, 5),
      stat(7, 2, 2, 6),
    ])
    m.filterPublicTracks.mockImplementation(async (ids: number[]) =>
      ids.filter((id) => id !== 6)
    )
    await listed()
    expect(idsOf('on-repeat')).toEqual([2, 4, 1, 5, 7])
  })

  it('rediscover: >=3 plays ever, none for 30 days, most played first', async () => {
    m.findPlayStatsByUser.mockResolvedValue([
      stat(1, 5, 0, 40),
      stat(2, 3, 0, 31),
      stat(3, 8, 1, 10), // played within 30 days: excluded
      stat(4, 2, 0, 50), // too few plays
      stat(5, 6, 0, 60),
      stat(6, 3, 0, 35),
      stat(7, 4, 0, 90),
    ])
    await listed()
    expect(idsOf('rediscover')).toEqual([5, 1, 7, 2, 6])
  })

  it('discovery: taste candidates the user never played', async () => {
    m.findPlayStatsByUser.mockResolvedValue([stat(1, 1, 0, 100)])
    m.findTasteProfile.mockResolvedValue({
      artistIds: [10],
      animeIds: [],
      genreIds: [],
    })
    m.findTracksByArtist.mockResolvedValue(range(1, 8))
    await listed()
    expect(idsOf('discovery')).toEqual(range(2, 7))
  })

  it('anime: one mix per top anime (max 3) with its tracks then similar ones', async () => {
    m.findTasteProfile.mockResolvedValue({
      artistIds: [],
      animeIds: [20, 21, 22, 23],
      genreIds: [],
    })
    m.findTracksByAnime.mockImplementation(async (id: number) => [
      id * 10,
      id * 10 + 1,
    ])
    m.findTracksBySimilarAnime.mockResolvedValue([1, 2, 3, 200])
    const keys = await listed()
    expect(keys.filter((key) => key.startsWith('anime:'))).toEqual([
      'anime:20',
      'anime:21',
      'anime:22',
    ])
    expect(idsOf('anime:20')).toEqual([200, 201, 1, 2, 3])
    expect(
      cachedSet().find((mix: { key: string }) => mix.key === 'anime:20').seed
    ).toEqual({
      type: 'anime',
      id: 20,
      name: 'Anime',
    })
  })

  it("taste: the seed tracks with the user's own first, seed carries its name", async () => {
    m.findPlayStatsByUser.mockResolvedValue([stat(8, 1, 0, 1)])
    m.findTasteProfile.mockResolvedValue({
      artistIds: [10],
      animeIds: [],
      genreIds: [],
    })
    m.findTracksByArtist.mockResolvedValue([1, 2, 3, 4, 5, 8])
    await listed()
    expect(idsOf('taste:artist:10')).toEqual([8, 1, 2, 3, 4, 5])
    expect(cachedSet()[0].seed).toEqual({
      type: 'artist',
      id: 10,
      name: 'Artist',
    })
  })

  it('taste: skips a seed that mostly repeats an earlier mix and drops shared tracks', async () => {
    m.findPlayStatsByUser.mockResolvedValue([stat(1, 1, 0, 1)])
    m.findTasteProfile.mockResolvedValue({
      artistIds: [10, 11],
      animeIds: [],
      genreIds: [30, 31],
    })
    m.findTracksByArtist.mockImplementation(async (id: number) =>
      id === 10 ? range(1, 10) : range(1, 8).concat(range(100, 2))
    ) // artist 11 shares 8/10 tracks: skipped
    m.findTracksByGenre.mockImplementation(async (id: number) =>
      id === 30 ? range(5, 10) : range(200, 6)
    ) // genre 30 shares 6/10 with artist 10: skipped; genre 31 distinct
    await listed()
    const taste = cachedSet().filter(
      (mix: { kind: string }) => mix.kind === 'taste'
    )
    expect(taste.map((mix: { key: string }) => mix.key)).toEqual([
      'taste:artist:10',
      'taste:genre:31',
    ])
  })

  it('omits mixes with fewer than 5 tracks', async () => {
    m.findPlayStatsByUser.mockResolvedValue([
      stat(1, 9, 9, 1),
      stat(2, 9, 9, 1),
    ])
    m.findTasteProfile.mockResolvedValue({
      artistIds: [10],
      animeIds: [],
      genreIds: [],
    })
    m.findTracksByArtist.mockResolvedValue([1, 2, 3, 4])
    const keys = await listed()
    expect(keys).not.toContain('on-repeat')
    expect(keys).not.toContain('taste:artist:10')
    expect(keys).toEqual(['popular'])
  })

  it('empty history yields a single popular mix', async () => {
    const { mixes } = await forYouService.list('u1')
    expect(mixes).toHaveLength(1)
    expect(mixes[0]).toMatchObject({
      key: 'popular',
      kind: 'popular',
      trackCount: 6,
    })
    expect(mixes[0]?.seed).toBeUndefined()
    expect(mixes[0]?.previewTracks).toHaveLength(4)
  })

  it('is deterministic for the same state', async () => {
    m.findPlayStatsByUser.mockResolvedValue(
      range(1, 8).map((id) => stat(id, 5, 3, 1))
    )
    const first = await listed()
    m.cacheSet.mockClear()
    const second = await listed()
    expect(second).toEqual(first)
    expect(first).toContain('on-repeat')
  })
})
