/**
 * Tests for {@link animeCarouselCache}.
 *
 * @module domains/anime/__tests__/cache/anime-carousel-cache
 * @remarks Each carousel theme gets its own versioned pool key. `@lib/cache` is mocked.
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', REDIS_URL: 'redis://localhost:6379' },
}))

const { cacheGet, cacheSet } = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
}))
vi.mock('@lib/cache/cache-primitives', () => ({ cacheGet, cacheSet }))

const { animeCarouselCache } = await import('@anime/cache/anime-carousel')

const theme = { genreId: 22, years: { from: 2013, to: 2019 } }

describe('animeCarouselCache', () => {
  it('keys a pool with the version and theme segment under the carousel prefix', () => {
    expect(animeCarouselCache.key(theme)).toBe(
      'anime:carousel:pool:v3:g22:y2013-2019'
    )
    expect(animeCarouselCache.key({})).toBe(
      'anime:carousel:pool:v3:gany:yany-now'
    )
  })

  it('reads and writes the pool through the theme key', async () => {
    const key = animeCarouselCache.key(theme)
    await animeCarouselCache.get(theme)
    expect(cacheGet).toHaveBeenCalledWith(key)

    await animeCarouselCache.set(theme, { criteria: theme, items: [] } as never)
    expect(cacheSet).toHaveBeenCalledWith(
      key,
      { criteria: theme, items: [] },
      expect.objectContaining({ ttlSeconds: expect.any(Number) })
    )
  })
})
