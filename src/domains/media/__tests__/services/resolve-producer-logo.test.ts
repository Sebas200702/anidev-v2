/**
 * Tests for the studio (producer) logo branch of {@link resolveMediaAssets}.
 *
 * @module domains/media/__tests__/services/resolve-producer-logo
 */
import { describe, expect, it, vi } from 'vitest'
import { MediaEntity, MediaSize } from '@media/types/media-types'

const producerGet = vi.fn()
vi.mock('@music/services/music-sources', () => ({
  musicSourceService: { getSources: vi.fn(async () => []) },
}))
vi.mock('@media/repositories/magazine-media', () => ({
  magazineMediaRepository: {},
}))
vi.mock('@media/repositories/producer-media', () => ({
  producerMediaRepository: {
    getMediaByEntityAndType: (args: unknown) => producerGet(args),
  },
}))
vi.mock('@media/repositories/anime-media', () => ({}))
vi.mock('@media/repositories/artist-media', () => ({}))
vi.mock('@media/repositories/manga-media', () => ({}))
vi.mock('@media/repositories/character-media', () => ({}))
vi.mock('@media/repositories/staff-media', () => ({}))
vi.mock('@media/repositories/episode-media', () => ({}))
vi.mock('@media/repositories/music-media', () => ({}))
vi.mock('@music/repositories/anime-music', () => ({
  animeMusicRepository: { findFirstAnimeByMusicIds: vi.fn() },
}))
vi.mock('@music/services/music-cover', () => ({
  musicCoverService: { resolveCoverUrl: vi.fn() },
}))

import { resolveMediaAssets } from '@media/services/resolve-media-assets'

describe('resolveMediaAssets — studio logos', () => {
  it('reads studio and magazine logos from the producer repository', async () => {
    const logo = {
      id: 1,
      mediaType: 'logo',
      src: 'https://x/l.png',
      size: null,
    }
    producerGet.mockResolvedValue([logo])
    const result = await resolveMediaAssets({
      entityType: MediaEntity.STUDIO,
      entityId: 11,
      mediaType: 'logo',
      mediaSize: MediaSize.DEFAULT,
      mediaId: 1,
    } as never)
    expect(producerGet).toHaveBeenCalledWith({
      mediaType: 'logo',
      producerId: 11,
    })
    expect(result).toEqual([logo])
  })
})
