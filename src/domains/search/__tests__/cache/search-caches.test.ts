/**
 * Keys and TTLs of the search caches: a changed key is a cold cache.
 *
 * @module domains/search/__tests__/cache/search-caches
 */
import { describe, expect, it, vi } from 'vitest'
import { CacheTtl } from '@lib/cache/ttl'

vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
}))

const { catalogStatsCache } = await import('@search/cache/catalog-stats')
const { searchMagazinesCache, searchStudiosCache } = await import(
  '@search/cache/search-producers'
)
const { cacheSet } = await import('@lib/cache/cache-primitives')

describe('search caches', () => {
  it('keys the catalog stats without user input', () => {
    expect(catalogStatsCache.key()).toBe('search:catalog-stats:v1')
    expect(catalogStatsCache.staleKey()).toBe('search:catalog-stats:v1:stale')
  })

  it('keys the studio search by its normalized query', () => {
    expect(searchStudiosCache.key({ page: 1, limit: 10 })).toBe(
      'producer:list:search:v4:studios:{"limit":10,"page":1}'
    )
  })

  it('keys the magazine search by its normalized query', () => {
    expect(searchMagazinesCache.key({ page: 2, limit: 10 })).toBe(
      'producer:list:search:v4:magazines:{"limit":10,"page":2}'
    )
  })

  it('stores producer searches and catalog stats for a day', async () => {
    await searchStudiosCache.set({ page: 1, limit: 10 }, { list: [], total: 0 })
    expect(cacheSet).toHaveBeenLastCalledWith(
      'producer:list:search:v4:studios:{"limit":10,"page":1}',
      { list: [], total: 0 },
      { ttlSeconds: CacheTtl.Long }
    )
    const counts = { anime: 1, manga: 2, music: 3, character: 4 }
    await catalogStatsCache.set(counts)
    expect(cacheSet).toHaveBeenLastCalledWith(
      'search:catalog-stats:v1',
      counts,
      {
        ttlSeconds: CacheTtl.Long,
      }
    )
  })
})
