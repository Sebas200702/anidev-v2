/**
 * Tests for {@link musicPageService}: the page data is composed from the
 * domain services, optional blocks degrade instead of failing the page, and a
 * missing song is a not-found. Collaborators mocked.
 *
 * @module domains/music/__tests__/services/music-page-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MusicNotFoundError } from '@music/errors'
import { dbError } from '@shared/errors/db-errors'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))
const m = vi.hoisted(() => ({
  getMusicDetailsById: vi.fn(),
  getMusicById: vi.fn(),
  findAnimeByMusicId: vi.fn(),
  getStoredLyrics: vi.fn(),
  countPlays: vi.fn(),
  getState: vi.fn(),
  getMusicList: vi.fn(),
  getMusicByAnimeId: vi.fn(),
  listPublishedContaining: vi.fn(),
}))
vi.mock('@music/services/music', () => ({
  musicService: { getMusicDetailsById: m.getMusicDetailsById },
}))
vi.mock('@music/repositories/music', () => ({
  musicRepository: { getMusicById: m.getMusicById },
}))
vi.mock('@music/repositories/anime-music', () => ({
  animeMusicRepository: { findAnimeByMusicId: m.findAnimeByMusicId },
}))
vi.mock('@music/services/music-lyrics', () => ({
  musicLyricsService: { getStoredLyrics: m.getStoredLyrics },
}))
vi.mock('@music/repositories/music-play', () => ({
  musicPlayRepository: { countPlays: m.countPlays },
}))
vi.mock('@music/services/music-like', () => ({
  musicLikeService: { getState: m.getState },
}))
vi.mock('@music/services/music-list', () => ({
  musicListService: { getMusicList: m.getMusicList },
}))
vi.mock('@music/services/anime-music', () => ({
  getMusicByAnimeId: m.getMusicByAnimeId,
}))
vi.mock('@user/services/playlist', () => ({
  playlistService: { listPublishedContaining: m.listPublishedContaining },
}))

const { musicPageService } = await import('@music/services/music-page')

const details = {
  title: 'Anytime Anywhere',
  type: 'ending',
  typeCode: 'ED',
  artist: [{ name: 'milet', malId: 49523 }],
  streams: [],
  versions: [],
}
const anime = {
  malId: 52991,
  title: 'Sousou no Frieren',
  titleJapanese: null,
  type: 'TV',
  episodeCount: 28,
  year: 2023,
  season: 'fall',
  sequence: 1,
  episodes: null,
}

beforeEach(() => {
  vi.resetAllMocks()
  m.getMusicDetailsById.mockResolvedValue({ value: details, isStale: false })
  m.getMusicById.mockResolvedValue({
    id: 12476,
    title: 'Anytime Anywhere',
    type: 'ED',
    duration: 89,
  })
  m.findAnimeByMusicId.mockResolvedValue([anime])
  m.getStoredLyrics.mockResolvedValue(null)
  m.countPlays.mockResolvedValue(41)
  m.getState.mockResolvedValue({ likeCount: 3, isLiked: true })
  m.getMusicList.mockResolvedValue({
    value: { list: [], total: 13 },
    isStale: false,
  })
  m.getMusicByAnimeId.mockResolvedValue({ value: [], isStale: false })
  m.listPublishedContaining.mockResolvedValue([])
})

describe('musicPageService.getMusicPage', () => {
  it('composes the page from the domain services', async () => {
    const { value } = await musicPageService.getMusicPage(12476, 'u1')
    expect(value).toMatchObject({
      id: 12476,
      href: '/music/12476/anytime-anywhere',
      playCount: 41,
      likeCount: 3,
      isLiked: true,
    })
    expect(m.getState).toHaveBeenCalledWith(12476, 'u1')
    expect(m.getMusicList).toHaveBeenCalledWith(
      expect.objectContaining({ limit: expect.any(Number) }),
      { artistIds: [49523] }
    )
    expect(m.getMusicByAnimeId).toHaveBeenCalledWith(52991)
  })

  it('throws MusicNotFoundError when the song is missing', async () => {
    m.getMusicById.mockResolvedValue(undefined)
    await expect(musicPageService.getMusicPage(1, null)).rejects.toBeInstanceOf(
      MusicNotFoundError
    )
  })

  it('passes the stale flag of the detail through', async () => {
    m.getMusicDetailsById.mockResolvedValue({ value: details, isStale: true })
    expect((await musicPageService.getMusicPage(12476, null)).isStale).toBe(
      true
    )
  })

  it('degrades optional blocks instead of failing the page', async () => {
    const failure = dbError('[X]', {}, new Error('down'))
    m.getStoredLyrics.mockRejectedValue(failure)
    m.countPlays.mockRejectedValue(failure)
    m.getState.mockRejectedValue(failure)
    m.getMusicList.mockRejectedValue(failure)
    m.getMusicByAnimeId.mockRejectedValue(failure)
    m.listPublishedContaining.mockRejectedValue(failure)
    const { value } = await musicPageService.getMusicPage(12476, null)
    expect(value).toMatchObject({
      lyrics: null,
      playCount: 0,
      likeCount: 0,
      isLiked: false,
      playlists: [],
      artistSongs: null,
      animeSongs: null,
    })
  })

  it('skips the artist and anime lists when the song has neither', async () => {
    m.findAnimeByMusicId.mockResolvedValue([])
    m.getMusicDetailsById.mockResolvedValue({
      value: { ...details, artist: [] },
      isStale: false,
    })
    await musicPageService.getMusicPage(12476, null)
    expect(m.getMusicList).not.toHaveBeenCalled()
    expect(m.getMusicByAnimeId).not.toHaveBeenCalled()
  })

  it('fails when the detail itself fails', async () => {
    m.getMusicDetailsById.mockRejectedValue(
      dbError('[X]', {}, new Error('down'))
    )
    await expect(musicPageService.getMusicPage(1, null)).rejects.toThrow()
  })
})
