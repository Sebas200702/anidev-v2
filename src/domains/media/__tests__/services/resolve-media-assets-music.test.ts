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
const musicGet = vi.fn()
const mangaGet = vi.fn()
const resolveCoverUrl = vi.fn()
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
vi.mock('@media/repositories/music-media', () => ({
  musicMediaRepository: {
    getMediaByEntityAndType: (args: unknown) => musicGet(args),
  },
}))
vi.mock('@music/services/music-cover', () => ({
  musicCoverService: {
    resolveCoverUrl: (id: number) => resolveCoverUrl(id),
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

    it('falls back to them when no file is stored', async () => {
      musicGet.mockResolvedValue([])
      getSources.mockResolvedValue(live)
      const assets = await resolveMusic('audio')
      expect(getSources).toHaveBeenCalledWith(5279)
      expect(assets.map((asset) => asset.src)).toEqual([
        'https://x/v1.ogg',
        'https://x/v2.ogg',
      ])
    })

    it('keeps the asked version and resolution', async () => {
      musicGet.mockResolvedValue([])
      getSources.mockResolvedValue(live)
      expect(
        (await resolveMusic('audio', { version: '2' })).map((a) => a.src)
      ).toEqual(['https://x/v2.ogg'])
      expect(
        (await resolveMusic('video', { resolution: '1080' })).map((a) => a.src)
      ).toEqual(['https://x/v1-1080.webm'])
    })

    it('does not ask for them when a file is stored', async () => {
      musicGet.mockResolvedValue([
        { id: 1, mediaType: 'audio', src: 'https://stored.ogg', size: '' },
      ])
      await resolveMusic('audio')
      expect(getSources).not.toHaveBeenCalled()
    })
  })

  it('forwards version and resolution for music paths', async () => {
    musicGet.mockResolvedValue([])
    await resolveMediaAssets({
      entityType: MediaEntity.MUSIC,
      entityId: 4,
      mediaType: MediaType.BANNER,
      mediaSize: MediaSize.DEFAULT,
      mediaId: 1,
      version: 'v2',
      resolution: '1080p',
    })
    expect(musicGet).toHaveBeenCalledWith({
      mediaType: MediaType.BANNER,
      musicId: 4,
      version: 'v2',
      resolution: '1080p',
    })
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
    expect(musicGet).not.toHaveBeenCalled()
    expect(result).toEqual([
      {
        id: 4,
        mediaType: 'cover',
        src: 'https://is1-ssl.mzstatic.com/c.jpg',
        size: 'default',
      },
    ])
  })

  it('returns no asset for a music cover nobody has', async () => {
    resolveCoverUrl.mockResolvedValue(undefined)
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
