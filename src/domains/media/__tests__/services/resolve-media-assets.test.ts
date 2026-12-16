/**
 * Tests for {@link resolveMediaAssets} repository dispatch.
 *
 * @module domains/media/__tests__/services/resolve-media-assets
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MediaEntity, MediaSize, MediaType } from '@media/types/media-types'
import { resolveMediaAssets } from '@media/services/resolve-media-assets'

const animeGet = vi.fn()
const characterGet = vi.fn()
const staffGet = vi.fn()
const episodeGet = vi.fn()
const musicGet = vi.fn()
const mangaGet = vi.fn()
const volumeGet = vi.fn()
const resolveCoverUrl = vi.fn()

vi.mock('@music/services/music-sources', () => ({
  musicSourceService: { getSources: vi.fn(async () => []) },
}))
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
vi.mock('@music/repositories/anime-music', () => ({
  animeMusicRepository: { findFirstAnimeByMusicIds: vi.fn() },
}))
vi.mock('@music/services/music-cover', () => ({
  musicCoverService: {
    resolveCoverUrl: (id: number) => resolveCoverUrl(id),
  },
}))
vi.mock('@media/repositories/manga-media', () => ({
  mangaMediaRepository: {
    getMediaByEntityAndType: (args: unknown) => mangaGet(args),
    getVolumeCover: (id: number, volume: number) => volumeGet(id, volume),
  },
}))

describe('resolveMediaAssets', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const volumePath = (mediaId?: number) => ({
    entityType: MediaEntity.MANGA,
    entityId: 13,
    mediaType: MediaType.VOLUME,
    mediaSize: MediaSize.DEFAULT,
    ...(mediaId === undefined ? {} : { mediaId }),
  })

  it('serves the cover of the volume named by the index segment', async () => {
    volumeGet.mockResolvedValue(['volume-3'])
    expect(await resolveMediaAssets(volumePath(3))).toEqual(['volume-3'])
    expect(volumeGet).toHaveBeenCalledWith(13, 3)
    expect(mangaGet).not.toHaveBeenCalled()
  })

  it('falls back to the manga covers when the volume has no art', async () => {
    volumeGet.mockResolvedValue([])
    mangaGet.mockResolvedValue(['cover'])
    expect(await resolveMediaAssets(volumePath(99))).toEqual(['cover'])
    expect(mangaGet).toHaveBeenCalledWith({
      mangaId: 13,
      mediaType: MediaType.COVER,
    })
    expect(await resolveMediaAssets(volumePath())).toEqual(['cover'])
  })

  it('dispatches manga paths to the manga repository', async () => {
    mangaGet.mockResolvedValue(['asset'])
    const result = await resolveMediaAssets({
      entityType: MediaEntity.MANGA,
      entityId: 1,
      mediaType: MediaType.COVER,
      mediaSize: MediaSize.LARGE,
    })

    expect(mangaGet).toHaveBeenCalledWith({
      mangaId: 1,
      mediaType: MediaType.COVER,
    })
    expect(result).toEqual(['asset'])
  })

  it('dispatches anime paths to the anime repository', async () => {
    animeGet.mockResolvedValue(['asset'])
    const result = await resolveMediaAssets({
      entityType: MediaEntity.ANIME,
      entityId: 7,
      mediaType: MediaType.POSTER,
      mediaSize: MediaSize.DEFAULT,
      mediaId: 1,
    })
    expect(result).toEqual(['asset'])
    expect(animeGet).toHaveBeenCalledWith({
      mediaType: MediaType.POSTER,
      animeId: 7,
    })
  })

  it('dispatches character paths to the character repository', async () => {
    characterGet.mockResolvedValue([])
    await resolveMediaAssets({
      entityType: MediaEntity.CHARACTER,
      entityId: 9,
      mediaType: MediaType.POSTER,
      mediaSize: MediaSize.DEFAULT,
      mediaId: 1,
    })
    expect(characterGet).toHaveBeenCalledWith({
      mediaType: MediaType.POSTER,
      characterId: 9,
    })
  })

  it('dispatches staff paths to the staff repository', async () => {
    staffGet.mockResolvedValue([])
    await resolveMediaAssets({
      entityType: MediaEntity.STAFF,
      entityId: 3,
      mediaType: MediaType.POSTER,
      mediaSize: MediaSize.DEFAULT,
      mediaId: 1,
    })
    expect(staffGet).toHaveBeenCalledWith({
      mediaType: MediaType.POSTER,
      staffId: 3,
    })
  })

  it('dispatches episode paths to the episode repository', async () => {
    episodeGet.mockResolvedValue([])
    await resolveMediaAssets({
      entityType: MediaEntity.EPISODE,
      entityId: 8,
      mediaType: 'video' as unknown as MediaType,
      mediaSize: MediaSize.DEFAULT,
      mediaId: 1,
    })
    expect(episodeGet).toHaveBeenCalledWith({
      mediaType: 'video',
      episodeId: 8,
    })
  })
})
