/**
 * Tests for {@link forYouService}: taste ranking, recent-play exclusion,
 * empty-history fallback and the per-user cache. Repositories mocked, no DB.
 *
 * @module domains/user/__tests__/services/for-you-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))
const m = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
  findPlayedByUser: vi.fn(),
  findTasteTrackIds: vi.fn(),
  findTasteProfile: vi.fn(),
  findTracksByAnime: vi.fn(),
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
  musicPlayRepository: { findPlayedByUser: m.findPlayedByUser },
}))
vi.mock('@music/repositories/for-you', () => ({
  findTasteProfile: m.findTasteProfile,
  findTracksByAnime: m.findTracksByAnime,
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

const { forYouService } = await import('@user/services/for-you')

const { FOR_YOU_RECENT_PLAY_LIMIT } = await import(
  '@user/services/for-you/constants'
)
const cards = (ids: number[]) => ids.map((id) => ({ id }))

beforeEach(() => {
  vi.clearAllMocks()
  m.cacheGet.mockResolvedValue(null)
  m.findPlayedByUser.mockResolvedValue([])
  m.findTasteTrackIds.mockResolvedValue([])
  m.findTasteProfile.mockResolvedValue({
    artistIds: [10],
    animeIds: [20],
    genreIds: [30],
  })
  m.findTracksByArtist.mockResolvedValue([1, 2, 3])
  m.findTracksByAnime.mockResolvedValue([2, 4])
  m.findTracksByGenre.mockResolvedValue([5, 3])
  m.findPopularTracks.mockResolvedValue([90, 91, 92])
  m.loadTrackCards.mockImplementation(async (ids: number[]) => cards(ids))
})

describe('forYouService.get', () => {
  it('ranks tracks by artist, anime and genre matches and is deterministic', async () => {
    m.findPlayedByUser.mockImplementation(
      async (_user: string, _since: Date, limit: number) =>
        limit === FOR_YOU_RECENT_PLAY_LIMIT ? [] : [7]
    )
    const first = await forYouService.get('u1')
    const second = await forYouService.get('u1')
    expect(first.source).toBe('personalized')
    // score = artist 3 + anime 2 + genre 1 per match: 2=5, 3=4, 1=3, 4=2, 5=1
    expect(first.tracks.map((track: { id: number }) => track.id)).toEqual([
      2, 3, 1, 4, 5,
    ])
    expect(second).toEqual(first)
  })

  it('excludes tracks played recently', async () => {
    m.findPlayedByUser
      .mockResolvedValueOnce([7, 2])
      .mockResolvedValueOnce([2, 3])
    const result = await forYouService.get('u1')
    const ids = result.tracks.map((track: { id: number }) => track.id)
    expect(ids).not.toContain(2)
    expect(ids).not.toContain(3)
    expect(ids).toEqual([1, 4, 5])
  })

  it('seeds the taste from owned and liked playlists too', async () => {
    m.findTasteTrackIds.mockResolvedValue([11, 12])
    await forYouService.get('u1')
    expect(m.findTasteProfile).toHaveBeenCalledWith(
      [11, 12],
      expect.any(Number)
    )
  })

  it('falls back to the popular list on an empty history', async () => {
    const result = await forYouService.get('u1')
    expect(m.findTasteProfile).not.toHaveBeenCalled()
    expect(result.source).toBe('popular')
    expect(result.tracks).toEqual(cards([90, 91, 92]))
  })

  it('serves the cached result without recomputing', async () => {
    const cached = { source: 'personalized', tracks: cards([1]) }
    m.cacheGet.mockResolvedValue(cached)
    await expect(forYouService.get('u1')).resolves.toEqual(cached)
    expect(m.findPlayedByUser).not.toHaveBeenCalled()
  })

  it('caches the computed result per user', async () => {
    await forYouService.get('u1')
    expect(m.cacheSet).toHaveBeenCalledWith(
      expect.stringContaining('u1'),
      expect.objectContaining({ source: 'popular' }),
      { ttlSeconds: 300 }
    )
  })
})
