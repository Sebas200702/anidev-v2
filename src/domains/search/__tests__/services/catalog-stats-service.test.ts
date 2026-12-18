/**
 * Unit tests for the About page catalog counts.
 *
 * @module domains/search/__tests__/services/catalog-stats-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const getCounts = vi.fn()

const cache = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
  withStaleCache: vi.fn(
    async (opts: {
      key: string
      staleKey: string
      getCache: () => Promise<unknown>
      setCache: (key: string, value: unknown) => Promise<unknown>
      setStaleCache: (key: string, value: unknown) => Promise<unknown>
      compute: () => Promise<unknown>
    }) => {
      await opts.getCache()
      const value = await opts.compute()
      await opts.setCache(opts.key, value)
      await opts.setStaleCache(opts.staleKey, value)
      return { value, isStale: false }
    }
  ),
}))
vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: cache.cacheGet,
  cacheSet: cache.cacheSet,
}))
vi.mock('@lib/cache/cache-store', () => ({
  withStaleCache: cache.withStaleCache,
}))
vi.mock('@search/repositories/catalog-stats', () => ({
  catalogStatsRepository: { getCounts },
}))

const { catalogStatsService, roundCatalogCount, toDisplayCounts } =
  await import('@search/services/catalog-stats')

describe('roundCatalogCount', () => {
  it('rounds down to the step and keeps small numbers as they are', () => {
    expect(roundCatalogCount(29_412, 100)).toBe(29_400)
    expect(roundCatalogCount(87_999, 1000)).toBe(87_000)
    expect(roundCatalogCount(42, 100)).toBe(42)
    expect(roundCatalogCount(-1, 100)).toBe(0)
  })
})

describe('catalogStatsService', () => {
  beforeEach(() => vi.clearAllMocks())

  it('maps repository counts to rounded display counts', async () => {
    getCounts.mockResolvedValue({
      anime: 29_412,
      manga: 71_250,
      music: 18_003,
      character: 87_999,
    })
    expect(await catalogStatsService.getCounts()).toEqual({
      anime: 29_400,
      manga: 71_200,
      music: 18_000,
      character: 87_000,
    })
    expect(
      toDisplayCounts({ anime: 5, manga: 5, music: 5, character: 5 })
    ).toEqual({ anime: 5, manga: 5, music: 5, character: 5 })
  })

  it('propagates a failure when nothing is cached', async () => {
    getCounts.mockRejectedValue(new Error('down'))
    await expect(catalogStatsService.getCounts()).rejects.toThrow('down')
  })
})
