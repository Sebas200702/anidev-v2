/**
 * Tests for {@link resolveMediaAssets}: music paths and unsupported entities.
 *
 * @module domains/media/__tests__/services/resolve-media-assets-music
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DomainError } from '@shared/errors/app-error'
import { MediaEntity, MediaSize, MediaType } from '@media/types/media-types'
import { resolveMediaAssets } from '@media/services/resolve-media-assets'

const animeGet = vi.fn()
const characterGet = vi.fn()
const staffGet = vi.fn()
const episodeGet = vi.fn()
const mangaGet = vi.fn()
const resolveCoverUrl = vi.fn()
const findFirstAnime = vi.fn()
const getSources = vi.fn()

vi.mock('@media/repositories/anime-media', () => ({
  animeMediaRepository: {
    getMediaByEntityAndType: (args: unknown) => animeGet(args),
  },
}))
vi.mock('@media/repositories/character-media', () => ({
  characterMediaRepository: {
    getMediaByEntityAndType: (args: unknown) => characterGet(args),
  },
}))
vi.mock('@media/repositories/producer-media', () => ({
  producerMediaRepository: { getMediaByEntityAndType: vi.fn() },
}))
vi.mock('@media/repositories/staff-media', () => ({
  staffMediaRepository: {
    getMediaByEntityAndType: (args: unknown) => staffGet(args),
  },
}))
vi.mock('@media/repositories/episode-media', () => ({
  episodeMediaRepository: {
    getMediaByEntityAndType: (args: unknown) => episodeGet(args),
  },
}))
vi.mock('@music/services/music-cover', () => ({
  musicCoverService: {
    resolveCoverUrl: (id: number) => resolveCoverUrl(id),
  },
}))
vi.mock('@music/repositories/anime-music', () => ({
  animeMusicRepository: {
    findFirstAnimeByMusicIds: (ids: number[]) => findFirstAnime(ids),
  },
}))
vi.mock('@music/services/music-sources', () => ({
  musicSourceService: { getSources: (id: number) => getSources(id) },
}))
vi.mock('@media/repositories/manga-media', () => ({
  mangaMediaRepository: {
    getMediaByEntityAndType: (args: unknown) => mangaGet(args),
  },
}))

describe('resolveMediaAssets', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('music sources resolved on demand', () => {
    const live = [
      {
        provider: 'a',
        audioUrl: 'https://x/v1.ogg',
        videoUrl: 'https://x/v1-720.webm',
        resolution: '720',
        version: 1,
      },
      {
        provider: 'a',
        videoUrl: 'https://x/v1-1080.webm',
        resolution: '1080',
        version: 1,
      },
      { provider: 'a', audioUrl: 'https://x/v2.ogg', version: 2 },
    ]
    const resolveMusic = (mediaType: string, extra: object = {}) =>
      resolveMediaAssets({
        entityType: MediaEntity.MUSIC,
        entityId: 5279,
        mediaType,
        mediaSize: MediaSize.DEFAULT,
        mediaId: 0,
        ...extra,
      } as Parameters<typeof resolveMediaAssets>[0])

    it('serves the files from them', async () => {
      getSources.mockResolvedValue(live)
      const assets = await resolveMusic('audio')
      expect(getSources).toHaveBeenCalledWith(5279)
      expect(assets.map((asset) => asset.src)).toEqual([
        'https://x/v1.ogg',
        'https://x/v2.ogg',
      ])
    })

    it('keeps the asked version and resolution', async () => {
      getSources.mockResolvedValue(live)
      expect(
        (await resolveMusic('audio', { version: '2' })).map((a) => a.src)
      ).toEqual(['https://x/v2.ogg'])
      expect(
        (await resolveMusic('video', { resolution: '1080' })).map((a) => a.src)
      ).toEqual(['https://x/v1-1080.webm'])
    })
  })

  it('returns nothing for another music media type', async () => {
    expect(
      await resolveMediaAssets({
        entityType: MediaEntity.MUSIC,
        entityId: 4,
        mediaType: MediaType.BANNER,
        mediaSize: MediaSize.DEFAULT,
        mediaId: 1,
      })
    ).toEqual([])
    expect(getSources).not.toHaveBeenCalled()
  })

  it('resolves a music cover from the cover service', async () => {
    resolveCoverUrl.mockResolvedValue('https://is1-ssl.mzstatic.com/c.jpg')
    const result = await resolveMediaAssets({
      entityType: MediaEntity.MUSIC,
      entityId: 4,
      mediaType: MediaType.COVER,
      mediaSize: MediaSize.DEFAULT,
      mediaId: 1,
    })
    expect(resolveCoverUrl).toHaveBeenCalledWith(4)
    expect(getSources).not.toHaveBeenCalled()
    expect(result).toEqual([
      {
        id: 4,
        mediaType: 'cover',
        src: 'https://is1-ssl.mzstatic.com/c.jpg',
        size: 'default',
      },
    ])
  })

  const coverPath = {
    entityType: MediaEntity.MUSIC,
    entityId: 4,
    mediaType: MediaType.COVER,
    mediaSize: MediaSize.DEFAULT,
    mediaId: 1,
  }

  it('falls back to the anime poster, large first, when no store has art', async () => {
    resolveCoverUrl.mockResolvedValue(undefined)
    findFirstAnime.mockResolvedValue([{ musicId: 4, malId: 52991, title: 'F' }])
    animeGet.mockResolvedValue([
      {
        id: 1,
        mediaType: 'poster',
        src: 'https://cdn/small.jpg',
        size: 'small',
      },
      {
        id: 2,
        mediaType: 'poster',
        src: 'https://cdn/large.jpg',
        size: 'large',
      },
    ])
    expect(await resolveMediaAssets(coverPath)).toEqual([
      {
        id: 2,
        mediaType: 'cover',
        src: 'https://cdn/large.jpg',
        size: 'default',
      },
      {
        id: 1,
        mediaType: 'cover',
        src: 'https://cdn/small.jpg',
        size: 'default',
      },
    ])
    expect(findFirstAnime).toHaveBeenCalledWith([4])
    expect(animeGet).toHaveBeenCalledWith({
      mediaType: 'poster',
      animeId: 52991,
    })
  })

  it('keeps the anime poster out when a store has art', async () => {
    resolveCoverUrl.mockResolvedValue('https://is1-ssl.mzstatic.com/c.jpg')
    await resolveMediaAssets(coverPath)
    expect(findFirstAnime).not.toHaveBeenCalled()
  })

  it('returns no asset when a song has neither store art nor an anime poster', async () => {
    resolveCoverUrl.mockResolvedValue(undefined)
    findFirstAnime.mockResolvedValue([])
    expect(await resolveMediaAssets(coverPath)).toEqual([])
  })

  it('returns no asset when the anime lookup fails', async () => {
    resolveCoverUrl.mockResolvedValue(undefined)
    findFirstAnime.mockRejectedValue(new Error('db down'))
    expect(
      await resolveMediaAssets({
        entityType: MediaEntity.MUSIC,
        entityId: 4,
        mediaType: MediaType.COVER,
        mediaSize: MediaSize.DEFAULT,
        mediaId: 1,
      })
    ).toEqual([])
  })

  it('throws a DomainError for an unsupported entity type', async () => {
    await expect(
      resolveMediaAssets({
        // @ts-expect-error deliberately unsupported entity for the error path
        entityType: 'people',
        entityId: 1,
        mediaType: MediaType.POSTER,
        mediaSize: MediaSize.DEFAULT,
        mediaId: 1,
      })
    ).rejects.toBeInstanceOf(DomainError)
  })
})
