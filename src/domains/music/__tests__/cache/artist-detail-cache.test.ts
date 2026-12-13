/**
 * Artist page cache: key format and stale-while-error wiring.
 *
 * @module domains/music/__tests__/cache/artist-detail-cache
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', REDIS_URL: 'redis://localhost:6379' },
}))

const { cacheGet, cacheSet, withStaleCache } = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
  withStaleCache: vi.fn(),
}))
vi.mock('@lib/cache', () => ({ cacheGet, cacheSet, withStaleCache }))

const { artistDetailCacheKey, withArtistDetailCache } = await import(
  '@music/cache/artist-detail'
)
const { CacheTtl } = await import('@lib/cache/config')

beforeEach(() => vi.clearAllMocks())

describe('artistDetailCacheKey', () => {
  it('namespaces the view and the stable args', () => {
    expect(artistDetailCacheKey('detail', 4214)).toBe(
      'music:artist-detail:detail:4214'
    )
  })

  it('ignores the field order of object args', () => {
    expect(artistDetailCacheKey('anime', { id: 1, page: 2 })).toBe(
      artistDetailCacheKey('anime', { page: 2, id: 1 })
    )
  })
})

describe('withArtistDetailCache', () => {
  const run = async () => {
    const compute = vi.fn()
    withStaleCache.mockResolvedValueOnce({ value: 1, isStale: false })
    await withArtistDetailCache('k', CacheTtl.Medium, compute)
    return { compute, options: withStaleCache.mock.calls[0][0] }
  }

  it('pairs the key with a `:stale` copy and hands over compute', async () => {
    const { compute, options } = await run()
    expect(options.key).toBe('k')
    expect(options.staleKey).toBe('k:stale')
    expect(options.compute).toBe(compute)
  })

  it('reads fresh and stale copies from the shared cache', async () => {
    const { options } = await run()
    options.getCache()
    options.getStaleCache('k:stale')
    expect(cacheGet).toHaveBeenNthCalledWith(1, 'k')
    expect(cacheGet).toHaveBeenNthCalledWith(2, 'k:stale')
  })

  it('writes the fresh copy with the TTL and the stale one with the stale TTL', async () => {
    const { options } = await run()
    options.setCache('k', { a: 1 })
    options.setStaleCache('k:stale', { a: 1 })
    expect(cacheSet).toHaveBeenNthCalledWith(
      1,
      'k',
      { a: 1 },
      { ttlSeconds: CacheTtl.Medium }
    )
    expect(cacheSet).toHaveBeenNthCalledWith(
      2,
      'k:stale',
      { a: 1 },
      { ttlSeconds: CacheTtl.Stale }
    )
  })
})
