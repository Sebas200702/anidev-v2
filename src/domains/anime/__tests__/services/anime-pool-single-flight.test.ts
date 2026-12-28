/**
 * Concurrent misses of one home theme build its pool once.
 *
 * @module domains/anime/__tests__/services/anime-pool-single-flight
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
    REDIS_URL: 'redis://localhost:6379',
  },
}))

const { getPopularWithMedia, buildPool } = vi.hoisted(() => ({
  getPopularWithMedia: vi.fn(async () => []),
  buildPool: vi.fn(async () => ({ items: [] })),
}))

/** A cache that always misses. */
const miss = vi.hoisted(() => ({
  wrap: (...args: unknown[]) => (args.at(-1) as () => Promise<unknown>)(),
}))
vi.mock('@anime/cache/anime-carousel', () => ({
  animeCarouselCache: { ...miss, key: () => 'carousel' },
}))
vi.mock('@anime/cache/anime-feature', () => ({
  animeFeatureCache: { ...miss, key: (kind: string) => `feature:${kind}` },
}))
vi.mock('@anime/repositories/anime-carousel', () => ({
  animeCarouselRepository: { getPopularWithMedia },
}))
vi.mock('@anime/services/anime-feature/build-pool', () => ({ buildPool }))
vi.mock('@media/services/get-anime-media', () => ({}))
vi.mock('@anime/repositories/anime-taxonomy', () => ({}))

const { animeCarouselService } = await import('@anime/services/anime-carousel')
const { animeFeatureService } = await import('@anime/services/anime-feature')

describe('home theme pools', () => {
  it('runs one carousel build for concurrent misses', async () => {
    await Promise.all([
      animeCarouselService.getCarousel(() => 0),
      animeCarouselService.getCarousel(() => 0),
    ])
    const once = getPopularWithMedia.mock.calls.length
    getPopularWithMedia.mockClear()

    await animeCarouselService.getCarousel(() => 0)

    expect(once).toBe(getPopularWithMedia.mock.calls.length)
  })

  it('runs one feature build for concurrent misses', async () => {
    await Promise.all([
      animeFeatureService.getFeature('banner', () => 0),
      animeFeatureService.getFeature('banner', () => 0),
    ])

    expect(buildPool).toHaveBeenCalledTimes(1)
  })
})
