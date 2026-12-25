/**
 * Tests for {@link authArtworkService}.
 *
 * @module domains/auth/__tests__/services/auth-artwork
 * @remarks Cache primitives are mocked; `defineCache` and the mapper are real.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', REDIS_URL: 'redis://localhost:6379' },
}))

const { cacheGet, cacheSet, getCarousel } = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
  getCarousel: vi.fn(),
}))
vi.mock('@lib/cache/cache-primitives', () => ({ cacheGet, cacheSet }))
vi.mock('@anime/services/anime-carousel', () => ({
  animeCarouselService: { getCarousel },
}))

const { authArtworkService } = await import('@auth/services/auth-artwork')

const KEY = 'auth:artwork:v1'
const item = (malId: number) => ({
  malId,
  title: `Anime ${malId}`,
  bannerImage: `/media/anime/${malId}/banner/large/1`,
  score: 8,
  year: 2013,
  season: 'spring',
})

beforeEach(() => {
  vi.resetAllMocks()
  cacheGet.mockResolvedValue(null)
})

describe('authArtworkService.getSlides', () => {
  it('draws, maps and stores the set for a day on a miss', async () => {
    getCarousel.mockResolvedValue({ items: [item(1), item(2)] })

    const slides = await authArtworkService.getSlides()

    expect(slides.map((slide) => slide.href)).toEqual([
      '/anime/1/anime-1',
      '/anime/2/anime-2',
    ])
    expect(cacheGet).toHaveBeenCalledWith(KEY)
    expect(cacheSet).toHaveBeenCalledWith(KEY, slides, { ttlSeconds: 86400 })
  })

  it('returns the stored set without drawing on a hit', async () => {
    const stored = [{ title: 'A' }, { title: 'B' }]
    cacheGet.mockResolvedValue(stored)

    expect(await authArtworkService.getSlides()).toEqual(stored)
    expect(getCarousel).not.toHaveBeenCalled()
  })

  it.each([0, 1])('returns but does not store %i slides', async (count) => {
    getCarousel.mockResolvedValue({ items: [item(1)].slice(0, count) })

    expect(await authArtworkService.getSlides()).toHaveLength(count)
    expect(cacheSet).not.toHaveBeenCalled()
  })

  it('returns an empty set when the carousel fails', async () => {
    getCarousel.mockRejectedValue(new Error('down'))

    expect(await authArtworkService.getSlides()).toEqual([])
    expect(cacheSet).not.toHaveBeenCalled()
  })
})
