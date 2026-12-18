/**
 * Tests for the music detail, list, anime-music, artist-search and sources caches.
 *
 * @module domains/music/__tests__/cache/music-caches
 * @remarks Pins the literal keys and TTLs; the cache primitives are mocked.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { MusicListFilters } from '@music/types'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', REDIS_URL: 'redis://localhost:6379' },
}))

const { cacheGet, cacheSet } = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
}))
vi.mock('@lib/cache/cache-primitives', () => ({ cacheGet, cacheSet }))

const { musicCache } = await import('@music/cache/music')
const { musicListCache, musicListItemsCache } = await import(
  '@music/cache/music-list'
)
const { animeMusicCache } = await import('@music/cache/anime-music-cache')
const { artistSearchCache } = await import('@music/cache/artist-search')
const { musicSourcesCache } = await import('@music/cache/music-sources')
const { CacheTtl } = await import('@lib/cache/config')

beforeEach(() => {
  vi.clearAllMocks()
})

describe('musicCache', () => {
  it('keeps the versioned id key and delegates get/set', async () => {
    expect(musicCache.key(42)).toBe('music:details:v2:42')

    await musicCache.get(42)
    expect(cacheGet).toHaveBeenCalledWith('music:details:v2:42')

    await musicCache.set(42, { title: 'X' } as never)
    expect(cacheSet).toHaveBeenCalledWith(
      'music:details:v2:42',
      { title: 'X' },
      { ttlSeconds: CacheTtl.Medium }
    )
  })
})

describe('animeMusicCache', () => {
  it('keeps the versioned anime key', async () => {
    expect(animeMusicCache.key(5114)).toBe('music:anime:v3:5114')
    expect(animeMusicCache.staleKey(5114)).toBe('music:anime:v3:5114:stale')

    await animeMusicCache.set(5114, [])
    expect(cacheSet).toHaveBeenCalledWith('music:anime:v3:5114', [], {
      ttlSeconds: CacheTtl.Medium,
    })
  })
})

describe('musicListCache', () => {
  const filters: MusicListFilters = { page: 1, limit: 10 } as MusicListFilters

  it('keeps the literal key of a filter set', () => {
    expect(musicListCache.key(filters)).toBe(
      'music:list:v6:{"limit":10,"page":1}'
    )
  })

  it('hits the same key for permuted filter field order', () => {
    const permuted = { limit: 10, page: 1 } as MusicListFilters
    expect(musicListCache.key(permuted)).toBe(musicListCache.key(filters))
  })

  it('delegates get/set with the filter key and the medium TTL', async () => {
    const key = musicListCache.key(filters)
    await musicListCache.get(filters)
    expect(cacheGet).toHaveBeenCalledWith(key)

    await musicListCache.set(filters, { list: [], total: 0 })
    expect(cacheSet).toHaveBeenCalledWith(
      key,
      { list: [], total: 0 },
      { ttlSeconds: CacheTtl.Medium }
    )
  })

  it('varies the key by year, provider and sort', () => {
    const base = { page: 1, limit: 10 } as MusicListFilters
    const keys = [
      base,
      { ...base, year: 2019 },
      { ...base, provider: ['spotify'] },
      { ...base, provider: ['spotify', 'apple'] },
      { ...base, sort: 'title' },
    ].map((value) => musicListCache.key(value as MusicListFilters))
    expect(new Set(keys).size).toBe(keys.length)
  })
})

describe('musicListItemsCache', () => {
  it('appends `:items` to the list key and keeps shelf pools Long', async () => {
    const filters = { page: 1, limit: 10 } as MusicListFilters
    expect(musicListItemsCache.key(filters)).toBe(
      'music:list:v6:{"limit":10,"page":1}:items'
    )
    expect(musicListItemsCache.staleKey(filters)).toBe(
      'music:list:v6:{"limit":10,"page":1}:items:stale'
    )

    await musicListItemsCache.set(filters, [])
    expect(cacheSet).toHaveBeenCalledWith(
      'music:list:v6:{"limit":10,"page":1}:items',
      [],
      { ttlSeconds: CacheTtl.Long }
    )
  })
})

describe('artistSearchCache', () => {
  it('keeps the versioned stable-query key', () => {
    expect(artistSearchCache.key({ page: 1, limit: 10, type: 'OP' })).toBe(
      'music:artist-search:v3:{"limit":10,"page":1,"type":"OP"}'
    )
  })
})

describe('musicSourcesCache', () => {
  it('keeps the unversioned track key and the long TTL', async () => {
    expect(musicSourcesCache.key(7)).toBe('music-src:7')

    await musicSourcesCache.set(7, [])
    expect(cacheSet).toHaveBeenCalledWith('music-src:7', [], {
      ttlSeconds: CacheTtl.Long,
    })
  })
})
