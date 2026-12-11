/**
 * Tests for {@link systemPlaylistService}: one generator per playlist kind,
 * limits, deterministic keys/order, idempotent reruns and empty skips.
 * Repositories mocked, no DB.
 *
 * @module domains/user/__tests__/services/system-playlists
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))

const tracks = vi.hoisted(() => ({
  findRecentSeasons: vi.fn(),
  findTracksBySeason: vi.fn(),
  findTopGenres: vi.fn(),
  findTracksByGenre: vi.fn(),
  findTopArtists: vi.fn(),
  findTracksByArtist: vi.fn(),
  findPopularTracks: vi.fn(),
}))
const playlists = vi.hoisted(() => ({
  upsertSystemPlaylist: vi.fn(),
}))
vi.mock('@music/repositories/system-playlist-tracks', () => ({
  systemPlaylistTracksRepository: tracks,
}))
vi.mock('@user/repositories/playlist', () => ({
  playlistRepository: playlists,
}))

const { systemPlaylistService } = await import(
  '@user/services/system-playlists'
)
const constants = await import('@user/services/system-playlists/constants')

const ids = (count: number, from = 1) =>
  Array.from({ length: count }, (_, index) => from + index)

const emptyCatalog = () => {
  tracks.findRecentSeasons.mockResolvedValue([])
  tracks.findTopGenres.mockResolvedValue([])
  tracks.findTopArtists.mockResolvedValue([])
  tracks.findPopularTracks.mockResolvedValue([])
}

beforeEach(() => {
  vi.clearAllMocks()
  emptyCatalog()
  playlists.upsertSystemPlaylist.mockResolvedValue({ id: 1, trackCount: 0 })
})

describe('systemPlaylistService.generateAll', () => {
  it('upserts one playlist per recent season keyed season:<year>-<season>', async () => {
    tracks.findRecentSeasons.mockResolvedValue([
      { year: 2026, season: 'fall', trackCount: 30 },
    ])
    tracks.findTracksBySeason.mockResolvedValue(ids(10))

    await systemPlaylistService.generateAll()

    expect(tracks.findRecentSeasons).toHaveBeenCalledWith(
      constants.SEASON_PLAYLIST_COUNT
    )
    expect(tracks.findTracksBySeason).toHaveBeenCalledWith(
      2026,
      'fall',
      constants.SYSTEM_PLAYLIST_TRACK_LIMIT
    )
    expect(playlists.upsertSystemPlaylist).toHaveBeenCalledWith(
      expect.objectContaining({
        generatorKey: 'season:2026-fall',
        musicIds: ids(10),
      })
    )
  })

  it('upserts genre playlists keyed genre:<slug> from the top genres', async () => {
    tracks.findTopGenres.mockResolvedValue([
      { id: 22, name: 'Slice of Life', trackCount: 90 },
    ])
    tracks.findTracksByGenre.mockResolvedValue(ids(8))

    await systemPlaylistService.generateAll()

    expect(tracks.findTopGenres).toHaveBeenCalledWith(
      constants.GENRE_PLAYLIST_COUNT
    )
    expect(tracks.findTracksByGenre).toHaveBeenCalledWith(
      22,
      constants.SYSTEM_PLAYLIST_TRACK_LIMIT
    )
    expect(playlists.upsertSystemPlaylist).toHaveBeenCalledWith(
      expect.objectContaining({
        generatorKey: 'genre:slice-of-life',
        musicIds: ids(8),
      })
    )
  })

  it('upserts artist playlists keyed artist:<id> for artists over the minimum', async () => {
    tracks.findTopArtists.mockResolvedValue([
      { id: 5, name: 'LiSA', trackCount: 12 },
    ])
    tracks.findTracksByArtist.mockResolvedValue(ids(12))

    await systemPlaylistService.generateAll()

    expect(tracks.findTopArtists).toHaveBeenCalledWith(
      constants.ARTIST_PLAYLIST_COUNT,
      constants.ARTIST_MIN_TRACKS
    )
    expect(playlists.upsertSystemPlaylist).toHaveBeenCalledWith(
      expect.objectContaining({
        generatorKey: 'artist:5',
        musicIds: ids(12),
      })
    )
  })

  it('upserts popular:global from the popularity seam', async () => {
    tracks.findPopularTracks.mockResolvedValue(ids(20))

    await systemPlaylistService.generateAll()

    expect(tracks.findPopularTracks).toHaveBeenCalledWith(
      constants.SYSTEM_PLAYLIST_TRACK_LIMIT
    )
    expect(playlists.upsertSystemPlaylist).toHaveBeenCalledWith(
      expect.objectContaining({
        generatorKey: 'popular:global',
        musicIds: ids(20),
      })
    )
  })

  it('keeps the repository order and never exceeds the track limit', async () => {
    tracks.findPopularTracks.mockResolvedValue(
      ids(constants.SYSTEM_PLAYLIST_TRACK_LIMIT + 20).reverse()
    )

    await systemPlaylistService.generateAll()

    const [input] = playlists.upsertSystemPlaylist.mock.calls[0] as [
      { musicIds: number[] },
    ]
    expect(input.musicIds).toHaveLength(constants.SYSTEM_PLAYLIST_TRACK_LIMIT)
    expect(input.musicIds[0]).toBe(constants.SYSTEM_PLAYLIST_TRACK_LIMIT + 20)
  })

  it('skips playlists below the minimum track count', async () => {
    tracks.findPopularTracks.mockResolvedValue(
      ids(constants.MIN_SYSTEM_PLAYLIST_TRACKS - 1)
    )

    const result = await systemPlaylistService.generateAll()

    expect(playlists.upsertSystemPlaylist).not.toHaveBeenCalled()
    expect(result).toEqual({ upserted: 0, skipped: 1 })
  })

  it('writes nothing for an empty catalog', async () => {
    const result = await systemPlaylistService.generateAll()

    expect(playlists.upsertSystemPlaylist).not.toHaveBeenCalled()
    expect(result).toEqual({ upserted: 0, skipped: 1 })
  })

  it('is idempotent: a rerun upserts the same keys and tracks', async () => {
    tracks.findPopularTracks.mockResolvedValue(ids(20))
    tracks.findTopArtists.mockResolvedValue([
      { id: 5, name: 'LiSA', trackCount: 12 },
    ])
    tracks.findTracksByArtist.mockResolvedValue(ids(12))

    await systemPlaylistService.generateAll()
    const first = playlists.upsertSystemPlaylist.mock.calls.slice()
    playlists.upsertSystemPlaylist.mockClear()
    await systemPlaylistService.generateAll()

    expect(playlists.upsertSystemPlaylist.mock.calls).toEqual(first)
  })
})
