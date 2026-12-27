/**
 * Artist page caches: literal key formats and TTLs.
 *
 * @module domains/music/__tests__/cache/artist-detail-cache
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', REDIS_URL: 'redis://localhost:6379' },
}))

const { cacheGet, cacheSet } = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
}))
vi.mock('@lib/cache/cache-primitives', () => ({ cacheGet, cacheSet }))

const { artistDetailCacheKey, artistDetailCache, artistAnimeCache } =
  await import('@music/cache/artist-detail')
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

describe('artistDetailCache', () => {
  it('keeps the versioned detail key and its stale twin', () => {
    expect(artistDetailCache.key(4214)).toBe(
      'music:artist-detail:detail:v10:4214'
    )
    expect(artistDetailCache.staleKey(4214)).toBe(
      'music:artist-detail:detail:v10:4214:stale'
    )
  })

  it('writes the fresh copy with the medium TTL', async () => {
    await artistDetailCache.set(4214, { id: 4214 } as never)
    expect(cacheSet).toHaveBeenCalledWith(
      'music:artist-detail:detail:v10:4214',
      { id: 4214 },
      { ttlSeconds: CacheTtl.Medium }
    )
  })
})

describe('artistAnimeCache', () => {
  it('keys the anime page by id, page and limit', () => {
    expect(artistAnimeCache.key({ id: 1, page: 2, limit: 10 })).toBe(
      'music:artist-detail:anime:{"id":1,"limit":10,"page":2}'
    )
  })
})
