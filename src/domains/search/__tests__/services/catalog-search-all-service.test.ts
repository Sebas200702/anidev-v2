/**
 * Tests for {@link catalogSearchAllService}.
 *
 * @module domains/search/__tests__/services/catalog-search-all-service
 * @remarks
 * The cache primitives are spied (`withStaleCache` is real); the per-catalog
 * {@link catalogSearchService} is mocked.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const { cacheGet, cacheSet } = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
}))
vi.mock('@lib/cache/cache-primitives', () => ({ cacheGet, cacheSet }))

const { search } = vi.hoisted(() => ({ search: vi.fn() }))
vi.mock('@search/services/catalog-search', () => ({
  catalogSearchService: { search },
}))

const { catalogSearchAllService } = await import(
  '@search/services/catalog-search-all'
)
const { CacheTtl } = await import('@lib/cache/ttl')
const { CATALOG_SEARCH_API_TYPES, SEARCH_ALL_CONCURRENCY } = await import(
  '@search/constants'
)

const pageOf = (type: string, total = 1) => ({
  value: { type, list: [{ id: `${type}-1` }], total },
  isStale: false,
})

describe('catalogSearchAllService.search', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    cacheGet.mockResolvedValue(null)
    search.mockImplementation(async ({ type }: { type: string }) =>
      pageOf(type)
    )
  })

  it('returns one group per catalog, in catalog order', async () => {
    const { value, isStale } = await catalogSearchAllService.search({
      q: 'frieren',
      limit: 2,
    })

    expect(value.map(({ type }) => type)).toEqual([...CATALOG_SEARCH_API_TYPES])
    expect(value[0]).toEqual({
      type: 'anime',
      list: [{ id: 'anime-1' }],
      total: 1,
      error: false,
    })
    expect(isStale).toBe(false)
    expect(search).toHaveBeenCalledWith({
      q: 'frieren',
      type: 'manga',
      page: 1,
      limit: 2,
    })
  })

  it('keeps the other catalogs when one fails, flagged and not cached', async () => {
    search.mockImplementation(async ({ type }: { type: string }) => {
      if (type === 'music') throw new Error('down')
      return pageOf(type)
    })

    const { value } = await catalogSearchAllService.search({
      q: 'frieren',
      limit: 2,
    })

    expect(value.find(({ type }) => type === 'music')).toEqual({
      type: 'music',
      list: [],
      total: 0,
      error: true,
    })
    expect(value.find(({ type }) => type === 'anime')?.total).toBe(1)
    expect(cacheSet).not.toHaveBeenCalled()
  })

  it('flags a partial answer stale so the edge never caches it', async () => {
    search.mockImplementation(async ({ type }: { type: string }) => {
      if (type === 'music') throw new Error('down')
      return pageOf(type)
    })

    const { isStale } = await catalogSearchAllService.search({
      q: 'frieren',
      limit: 2,
    })

    expect(isStale).toBe(true)
  })

  it('caches a complete answer under the versioned All key', async () => {
    search.mockImplementation(async ({ type }: { type: string }) => ({
      value: { type, list: [], total: 0 },
      isStale: false,
    }))

    await catalogSearchAllService.search({ q: 'frieren', limit: 2 })

    const key = 'search:all:v4:{"limit":2,"q":"frieren"}'
    expect(cacheGet).toHaveBeenCalledWith(key)
    expect(cacheSet).toHaveBeenCalledWith(key, expect.any(Array), {
      ttlSeconds: CacheTtl.Medium,
    })
    expect(cacheSet).toHaveBeenCalledWith(`${key}:stale`, expect.any(Array), {
      ttlSeconds: CacheTtl.Stale,
    })
  })

  it('skips the people catalogs for a query below their minimum', async () => {
    const { value } = await catalogSearchAllService.search({ q: 'a', limit: 2 })

    const searched = search.mock.calls.map(([query]) => query.type)
    expect(searched).not.toContain('characters')
    expect(searched).not.toContain('staff')
    expect(value.find(({ type }) => type === 'staff')).toEqual({
      type: 'staff',
      list: [],
      total: 0,
      error: false,
    })
  })

  it('flags the answer stale when any catalog served a stale copy', async () => {
    search.mockImplementation(async ({ type }: { type: string }) => ({
      ...pageOf(type),
      isStale: type === 'studios',
    }))

    const { isStale } = await catalogSearchAllService.search({
      q: 'madhouse',
      limit: 2,
    })

    expect(isStale).toBe(true)
  })

  it(`never runs more than ${SEARCH_ALL_CONCURRENCY} catalogs at once`, async () => {
    let running = 0
    let peak = 0
    search.mockImplementation(async ({ type }: { type: string }) => {
      running += 1
      peak = Math.max(peak, running)
      await new Promise((resolve) => setTimeout(resolve, 5))
      running -= 1
      return pageOf(type)
    })

    await catalogSearchAllService.search({ q: 'frieren', limit: 2 })

    expect(peak).toBe(SEARCH_ALL_CONCURRENCY)
    expect(search).toHaveBeenCalledTimes(CATALOG_SEARCH_API_TYPES.length)
  })
})
