/**
 * Unit tests for the home feature (spotlight / banner) service.
 *
 * @module domains/anime/__tests__/services/anime-feature-service
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: vi.fn(async () => null),
  cacheSet: vi.fn(async () => undefined),
}))
vi.mock('@anime/cache/anime-feature', () => ({
  animeFeatureCache: {
    wrap: async (
      _kind: string,
      _criteria: unknown,
      compute: () => Promise<unknown>
    ) => compute(),
  },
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

  it('keeps the single-block contract: undefined when the pool is empty', async () => {
    getPopularWithMedia.mockResolvedValue([])

    expect(
      await animeFeatureService.getFeature('banner', () => 0)
    ).toBeUndefined()
  })
})

describe('animeFeatureService.getFeatures', () => {
  it('starts both pool loads before either resolves', async () => {
    const releases: Array<() => void> = []
    getPopularWithMedia.mockReset()
    getPopularWithMedia.mockImplementation(
      () =>
        new Promise((resolve) =>
          releases.push(() => resolve(rows(1, 2, 3, 4, 5, 6)))
        )
    )

    const pending = animeFeatureService.getFeatures(() => 0)
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(getPopularWithMedia).toHaveBeenCalledTimes(2)
    for (const release of releases) release()
    await pending
  })

  it('keeps the banner off the spotlight and the excluded anime', async () => {
    getPopularWithMedia.mockReset()
    getPopularWithMedia.mockResolvedValue(rows(1, 2, 3, 4, 5, 6))

    const { spotlight, banner } = await animeFeatureService.getFeatures(
      () => 0,
      [1]
    )

    expect(spotlight).toEqual({ malId: 2 })
    expect(banner).toEqual({ malId: 3 })
  })

  it('still returns the other block when one pool fails', async () => {
    getPopularWithMedia.mockReset()
    getPopularWithMedia
      .mockRejectedValueOnce(new Error('down'))
      .mockResolvedValue(rows(1, 2, 3, 4, 5, 6))

    const { spotlight, banner } = await animeFeatureService.getFeatures(() => 0)

    expect(spotlight).toBeUndefined()
    expect(banner).toEqual({ malId: 1 })
  })
})
