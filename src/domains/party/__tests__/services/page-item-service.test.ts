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
  mangaChaptersService: { getChapterSources: m.chapterSources },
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
import { InfraError } from '@shared/errors/app-error'

beforeEach(() => vi.resetAllMocks())

describe('loadPageItem episode', () => {
  it('maps the episode with the anime title and poster', async () => {
    m.episode.mockResolvedValue({ value: { n: 3 } })
    m.details.mockResolvedValue({ value: { title: 'Frieren', imageUrl: '/p' } })
    m.mapEpisode.mockReturnValue('item')
    const page = { kind: 'episode', resourceId: 'r', malId: 9, number: 3 }
    expect(await loadPageItem(page as never)).toEqual({ party: 'item' })
    expect(m.episode).toHaveBeenCalledWith(9, 3)
    expect(m.mapEpisode).toHaveBeenCalledWith({
      malId: 9,
      animeTitle: 'Frieren',
      posterUrl: '/p',
      episode: { n: 3 },
    })
  })

  it('is undefined for an episode that has not aired', async () => {
    const release = { airsAt: '2999-01-01T00:00:00Z', isEstimated: false }
    m.episode.mockResolvedValue({ value: { release } })
    m.details.mockResolvedValue({ value: { title: 'Frieren' } })
    const page = { kind: 'episode', malId: 9, number: 3 } as never
    expect(await loadPageItem(page)).toBeUndefined()
    expect(m.mapEpisode).not.toHaveBeenCalled()
  })

  it('is undefined for a missing record but rethrows infra failures', async () => {
    const page = { kind: 'episode', malId: 9, number: 3 } as never
    m.episode.mockRejectedValue(new Error('not found'))
    m.details.mockResolvedValue({ value: {} })
    expect(await loadPageItem(page)).toBeUndefined()
    m.episode.mockRejectedValue(new InfraError('CACHE_ERROR' as never, 'down'))
    await expect(loadPageItem(page)).rejects.toBeInstanceOf(InfraError)
  })
})

describe('loadPageItem music', () => {
  const page = { kind: 'music', musicId: 5 } as never
  it('builds a song item with the first anime and the cover', async () => {
    m.music.mockResolvedValue({ value: { t: 1 } })
    m.animeOf.mockResolvedValue([{ id: 1 }])
    m.playable.mockReturnValue(true)
    m.songItem.mockReturnValue('song')
    expect(await loadPageItem(page)).toEqual({ party: 'song' })
    expect(m.songItem).toHaveBeenCalledWith({
      musicId: 5,
      details: { t: 1 },
      anime: { id: 1 },
      coverUrl: 'cover:5:300',
    })
  })

  it('still builds the item when the anime link lookup fails', async () => {
    m.music.mockResolvedValue({ value: {} })
    m.animeOf.mockRejectedValue(new Error('x'))
    m.playable.mockReturnValue(true)
    m.songItem.mockReturnValue('song')
    await loadPageItem(page)
    expect(m.songItem.mock.calls[0]?.[0].anime).toBeUndefined()
  })

  it('is undefined for a song that cannot play', async () => {
    m.music.mockResolvedValue({ value: {} })
    m.animeOf.mockResolvedValue([])
    m.playable.mockReturnValue(false)
    expect(await loadPageItem(page)).toBeUndefined()
    expect(m.songItem).not.toHaveBeenCalled()
  })
})
