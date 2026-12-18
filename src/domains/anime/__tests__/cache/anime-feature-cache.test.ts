/**
 * Tests for {@link animeFeatureCache}.
 *
 * @module domains/anime/__tests__/cache/anime-feature-cache
 * @remarks Each block kind and theme gets its own pool, beside the carousel
 * pools. `@lib/cache` is mocked.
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

const { animeFeatureCache } = await import('@anime/cache/anime-feature')

const theme = { genreId: 22, years: { from: 2013, to: 2019 } }

describe('animeFeatureCache', () => {
  it('keys a pool by block kind and theme, under the carousel prefix', () => {
    expect(animeFeatureCache.key('spotlight', theme)).toBe(
      'anime:carousel:feature:v3:spotlight:g22:y2013-2019'
    )
    expect(animeFeatureCache.key('banner', {})).toBe(
      'anime:carousel:feature:v3:banner:gany:yany-now'
    )
  })

  it('reads and writes the pool through the theme key', async () => {
    const key = animeFeatureCache.key('banner', theme)
    await animeFeatureCache.get('banner', theme)
    expect(cacheGet).toHaveBeenCalledWith(key)

    await animeFeatureCache.set('banner', theme, [] as never)
    expect(cacheSet).toHaveBeenCalledWith(
      key,
      [],
      expect.objectContaining({ ttlSeconds: expect.any(Number) })
    )
  })
})
