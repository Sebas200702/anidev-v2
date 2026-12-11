/**
 * Unit tests for the home feature (spotlight / banner) service.
 *
 * @module domains/anime/__tests__/services/anime-feature-service
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@lib/cache', () => ({
  withCache: async ({ compute }: { compute: () => Promise<unknown> }) =>
    compute(),
}))
vi.mock('@anime/cache/anime-feature', () => ({
  animeFeatureCache: { key: vi.fn(), get: vi.fn(), set: vi.fn() },
}))

const { getPopularWithMedia } = vi.hoisted(() => ({
  getPopularWithMedia: vi.fn(),
}))
vi.mock('@anime/repositories/anime-carousel', () => ({
  animeCarouselRepository: { getPopularWithMedia },
}))
vi.mock('@anime/services/anime-carousel/artwork', () => ({
  loadAnimeArtwork: async () => ({
    mediaByAnime: {},
    genresByAnime: new Map(),
  }),
}))
vi.mock('@anime/mappers/anime-feature', () => ({
  mapAnimeFeature: ({ anime }: { anime: { malId: number } }) => ({
    malId: anime.malId,
  }),
}))

const { animeFeatureService } = await import('@anime/services/anime-feature')

const rows = (...ids: number[]) => ids.map((malId) => ({ malId }))

describe('animeFeatureService.getFeature', () => {
  it('asks for the block artwork and relaxes a narrow theme', async () => {
    getPopularWithMedia
      .mockResolvedValueOnce(rows(1))
      .mockResolvedValue(rows(1, 2, 3, 4, 5, 6))

    const feature = await animeFeatureService.getFeature('spotlight', () => 0)

    expect(getPopularWithMedia).toHaveBeenCalledWith(24, expect.anything(), [
      'clearart',
    ])
    expect(getPopularWithMedia.mock.calls.length).toBeGreaterThan(1)
    expect(feature).toEqual({ malId: 1 })
  })

  it('skips the anime already shown elsewhere on the page', async () => {
    getPopularWithMedia.mockResolvedValue(rows(1, 2, 3, 4, 5, 6))

    const feature = await animeFeatureService.getFeature(
      'banner',
      () => 0,
      [1, 2]
    )

    expect(feature).toEqual({ malId: 3 })
  })
})
