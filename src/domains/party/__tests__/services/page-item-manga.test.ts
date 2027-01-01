import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const m = vi.hoisted(() => ({
  episode: vi.fn(),
  details: vi.fn(),
  mapEpisode: vi.fn(),
  music: vi.fn(),
  animeOf: vi.fn(),
  playable: vi.fn(),
  songItem: vi.fn(),
  chapterSources: vi.fn(),
  volumes: vi.fn(),
  mangaFull: vi.fn(),
  parseChapter: vi.fn(),
  mangaItem: vi.fn(),
}))
vi.mock('@anime/mappers/episode-media-item', () => ({
  mapEpisodeToMediaItem: m.mapEpisode,
}))
vi.mock('@anime/services/anime', () => ({
  animeService: { getAnimeDetails: m.details },
}))
vi.mock('@anime/services/anime-episodes', () => ({
  animeEpisodesService: { getEpisodeForPage: m.episode },
}))
vi.mock('@manga/services/manga-chapters', () => ({
  mangaChaptersService: {
    getChapterSources: m.chapterSources,
    resolveVolumes: m.volumes,
  },
}))
vi.mock('@manga/services/manga-full', () => ({
  mangaFullService: { getMangaFullByMalId: m.mangaFull },
}))
vi.mock('@manga/utils/manga-chapter-id', () => ({
  parseChapterId: m.parseChapter,
}))
vi.mock('@music/constants', () => ({ MUSIC_COVER_WIDTH: 300 }))
vi.mock('@music/repositories/anime-music', () => ({
  animeMusicRepository: { findFirstAnimeByMusicIds: m.animeOf },
}))
vi.mock('@music/services/music', () => ({
  musicService: { getMusicDetailsById: m.music },
}))
vi.mock('@music/utils/load-song-page', () => ({
  buildSongCoverUrl: (id: number, width: number) => `cover:${id}:${width}`,
}))
vi.mock('@music/utils/song-item', () => ({ createSongItem: m.songItem }))
vi.mock('@music/utils/song-playable', () => ({ isSongPlayable: m.playable }))
vi.mock('@party/utils/to-party-item', () => ({
  toPartyItem: (item: unknown) => ({ party: item }),
}))
vi.mock('@player/utils/manga-item', () => ({ createMangaItem: m.mangaItem }))

import { loadPageItem } from '@party/services/page-item/service'

beforeEach(() => vi.resetAllMocks())

describe('loadPageItem manga', () => {
  const page = { kind: 'manga', malId: 2, chapterId: 'c1' } as never
  beforeEach(() => {
    m.mangaItem.mockImplementation((arg) => arg)
    m.volumes.mockResolvedValue([3])
  })

  it('is undefined for an unreadable chapter id', async () => {
    m.parseChapter.mockReturnValue(null)
    expect(await loadPageItem(page)).toBeUndefined()
  })

  it('reads a stored chapter and fills the manga details', async () => {
    m.parseChapter.mockReturnValue({ kind: 'stored', id: 'db1' })
    m.chapterSources.mockResolvedValue({ number: '4', language: 'en' })
    m.mangaFull.mockResolvedValue({
      value: { title: 'Berserk', imageUrl: '/b', type: 'manga' },
    })
    expect(await loadPageItem(page)).toEqual({
      party: {
        malId: 2,
        chapterId: 'c1',
        chapterNumber: 4,
        volume: 3,
        language: 'en',
        title: 'Berserk',
        artworkUrl: '/b',
        mangaType: 'manga',
      },
    })
    expect(m.chapterSources).toHaveBeenCalledWith(2, 'db1')
  })

  it('falls back to a generic title when the manga is unknown', async () => {
    m.parseChapter.mockReturnValue({ kind: 'stored', id: 'db1' })
    m.chapterSources.mockResolvedValue({ number: 1, language: 'en' })
    m.mangaFull.mockRejectedValue(new Error('x'))
    const item = (await loadPageItem(page)) as never as {
      party: { title: string; artworkUrl?: string }
    }
    expect(item.party.title).toBe('Manga')
    expect(item.party.artworkUrl).toBeUndefined()
  })

  it('is undefined for a stored chapter nobody has', async () => {
    m.parseChapter.mockReturnValue({ kind: 'stored', id: 'db1' })
    m.chapterSources.mockResolvedValue(undefined)
    m.mangaFull.mockResolvedValue(null)
    expect(await loadPageItem(page)).toBeUndefined()
  })

  it('needs the manga for a numbered chapter, which has no language', async () => {
    m.parseChapter.mockReturnValue({ kind: 'numbered', number: 7 })
    m.mangaFull.mockResolvedValue(null)
    expect(await loadPageItem(page)).toBeUndefined()
    m.mangaFull.mockResolvedValue({ value: { title: 'T', imageUrl: null } })
    const item = (await loadPageItem(page)) as never as {
      party: { chapterNumber: number; language: string; artworkUrl?: string }
    }
    expect(item.party).toMatchObject({ chapterNumber: 7, language: '' })
    expect(item.party.artworkUrl).toBeUndefined()
    expect(m.chapterSources).not.toHaveBeenCalled()
  })
})
