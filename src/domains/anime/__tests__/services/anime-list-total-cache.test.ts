/**
 * Tests for the separately cached total of {@link animeListService.getAnimeList}.
 *
 * @module domains/anime/__tests__/services/anime-list-total-cache
 * @remarks
 * The page cache is keyed by the full filters (page included), so a pager
 * used to recount on every page. The total is cached by the filters alone.
 * An in-memory fake stands in for Dragonfly.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const store = vi.hoisted(() => new Map<string, unknown>())
vi.mock('@lib/cache', async () => {
  const { stableStringify } = await import('@lib/cache/stable-stringify')
  const { CacheKeyPrefix, CacheTtl } = await import('@lib/cache/config')
  return {
    stableStringify,
    CacheKeyPrefix,
    CacheTtl,
    cacheGet: async (key: string) => store.get(key) ?? null,
    cacheSet: async (key: string, value: unknown) => {
      store.set(key, value)
    },
    withStaleCache: async (o: {
      getCache: () => Promise<unknown>
      setCache: (k: string, v: unknown) => Promise<unknown>
      setStaleCache: (k: string, v: unknown) => Promise<unknown>
      compute: () => Promise<unknown>
      key: string
      staleKey: string
    }) => {
      const hit = await o.getCache()
      if (hit !== null && hit !== undefined) {
        return { value: hit, isStale: false }
      }
      const value = await o.compute()
      await o.setCache(o.key, value)
      await o.setStaleCache(o.staleKey, value)
      return { value, isStale: false }
    },
  }
})

const { getAnimeList, getAnimeListCount } = vi.hoisted(() => ({
  getAnimeList: vi.fn(),
  getAnimeListCount: vi.fn(),
}))
vi.mock('@anime/repositories/anime-list', () => ({
  animeListRepository: { getAnimeList, getAnimeListCount },
}))
vi.mock('@anime/mappers/anime-card', () => ({
  mapAnimeListToCards: () => ['card'],
}))
vi.mock('@anime/mappers/anime-filters', () => ({
  mapAnimeFilters: (p: Record<string, unknown>) => ({ ...p }),
}))

const { animeListService } = await import('@anime/services/anime-list')

beforeEach(() => {
  store.clear()
  vi.clearAllMocks()
  getAnimeList.mockResolvedValue([{ malId: 1 }])
  getAnimeListCount.mockResolvedValue(42)
})

describe('animeListService.getAnimeList total cache', () => {
  it('counts once across pages, sorts and page sizes of the same filters', async () => {
    const params = { query: 'naruto', genre: 'Action' }
    const first = await animeListService.getAnimeList({
      ...params,
      page: '1',
    } as never)
    const second = await animeListService.getAnimeList({
      ...params,
      page: '2',
    } as never)
    const sorted = await animeListService.getAnimeList({
      ...params,
      page: '1',
      sort: 'year',
      limit: '10',
    } as never)

    expect(getAnimeListCount).toHaveBeenCalledTimes(1)
    expect(getAnimeList).toHaveBeenCalledTimes(3)
    expect(first.value.total).toBe(42)
    expect(second.value.total).toBe(42)
    expect(sorted.value.total).toBe(42)
  })

  it('counts again when a filter changes', async () => {
    await animeListService.getAnimeList({ query: 'a', page: '1' } as never)
    await animeListService.getAnimeList({ query: 'b', page: '1' } as never)
    expect(getAnimeListCount).toHaveBeenCalledTimes(2)
  })

  it('keeps the page cache: the same page is served without queries', async () => {
    const params = { query: 'a', page: '1' } as never
    await animeListService.getAnimeList(params)
    await animeListService.getAnimeList(params)
    expect(getAnimeList).toHaveBeenCalledTimes(1)
    expect(getAnimeListCount).toHaveBeenCalledTimes(1)
  })

  it('caches a zero total (an empty result is still a result)', async () => {
    getAnimeListCount.mockResolvedValue(0)
    await animeListService.getAnimeList({ query: 'z', page: '1' } as never)
    await animeListService.getAnimeList({ query: 'z', page: '2' } as never)
    expect(getAnimeListCount).toHaveBeenCalledTimes(1)
  })
})
