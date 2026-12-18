/**
 * Tests for the filter normalization and cache keys of
 * {@link searchProducersService}.
 *
 * @module domains/search/__tests__/services/search-producers-filters
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const repository = vi.hoisted(() => ({
  getStudios: vi.fn(),
  countStudios: vi.fn(),
  getMagazines: vi.fn(),
  countMagazines: vi.fn(),
}))
const cache = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
  withStaleCache: vi.fn(
    async (opts: { key: string; compute: () => Promise<unknown> }) => ({
      value: await opts.compute(),
      isStale: false,
    })
  ),
}))
vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: cache.cacheGet,
  cacheSet: cache.cacheSet,
}))
vi.mock('@lib/cache/cache-store', () => ({
  withStaleCache: cache.withStaleCache,
}))
vi.mock('@search/repositories/search-producers', () => ({
  searchProducersRepository: repository,
}))

const { searchProducersService } = await import(
  '@search/services/search-producers'
)

const query = { query: 'pierrot', page: 1, limit: 10 }

describe('searchProducersService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    for (const list of [repository.getStudios, repository.getMagazines])
      list.mockResolvedValue([])
    for (const count of [repository.countStudios, repository.countMagazines])
      count.mockResolvedValue(0)
  })

  it('normalizes the studio filters before the cache key and repository', async () => {
    await searchProducersService.searchStudios({
      query: '  ',
      page: 1,
      limit: 24,
      role: ['licensor', 'studio', 'studio'],
      minTitles: 5,
      decade: 1990,
      sort: 'titles',
    })
    await searchProducersService.searchStudios({
      sort: 'titles',
      decade: 1990,
      minTitles: 5,
      role: ['studio', 'licensor'],
      limit: 24,
      page: 1,
    })

    const normalized = {
      page: 1,
      limit: 24,
      role: ['studio', 'licensor'],
      minTitles: 5,
      decade: 1990,
      sort: 'titles',
    }
    expect(repository.getStudios).toHaveBeenNthCalledWith(1, normalized)
    expect(repository.countStudios).toHaveBeenNthCalledWith(1, normalized)
    const [first, second] = cache.withStaleCache.mock.calls.map(
      ([opts]) => opts.key
    )
    expect(first).toBe(second)
    expect(first).toMatch(/studios.*decade.*1990/)
  })

  it('varies the cache key with every filter and drops empty roles', async () => {
    await searchProducersService.searchStudios({ ...query, role: [] })
    await searchProducersService.searchStudios(query)
    await searchProducersService.searchStudios({ ...query, role: ['studio'] })
    await searchProducersService.searchMagazines({ ...query, active: true })
    await searchProducersService.searchMagazines({ ...query, active: false })
    await searchProducersService.searchMagazines(query)

    const keys = cache.withStaleCache.mock.calls.map(([opts]) => opts.key)
    expect(keys[0]).toBe(keys[1])
    expect(keys[2]).not.toBe(keys[1])
    expect(keys[3]).not.toBe(keys[4])
    expect(keys[4]).toBe(keys[5])
    expect(repository.getMagazines).toHaveBeenLastCalledWith(query)
  })
})
