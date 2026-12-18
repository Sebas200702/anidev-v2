/**
 * Tests for {@link artistSearchService}.
 *
 * @module domains/music/__tests__/services/artist-search-service
 * @remarks
 * The cache primitives are mocked to always miss; the repository is mocked.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: vi.fn(async () => null),
  cacheSet: vi.fn(async () => undefined),
  cacheDel: vi.fn(async () => undefined),
}))
vi.mock('@media/mappers/media-url', () =>
  import('@shared/__tests__/helpers/media-url-mock').then((m) =>
    m.mediaUrlModule()
  )
)

const { search, count } = vi.hoisted(() => ({
  search: vi.fn(),
  count: vi.fn(),
}))
vi.mock('@music/repositories/artist-search', () => ({
  artistSearchRepository: { search, count },
}))

const { artistSearchService } = await import('@music/services/artist-search')

describe('artistSearchService.search', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns the mapped page and the total', async () => {
    search.mockResolvedValue([
      { id: 7, name: 'Yoko Kanno', malId: 1, songs: 20, anime: 11 },
      { id: 8, name: 'YOASOBI', malId: null, songs: 3, anime: 2 },
    ])
    count.mockResolvedValue(2)
    const query = { query: 'yo', page: 1, limit: 10 }

    const { value, isStale } = await artistSearchService.search(query)

    expect(search).toHaveBeenCalledWith(query)
    expect(count).toHaveBeenCalledWith({ query: 'yo' })
    expect(isStale).toBe(false)
    expect(value).toEqual({
      total: 2,
      list: [
        {
          id: 7,
          name: 'Yoko Kanno',
          malId: 1,
          songs: 20,
          anime: 11,
          imageUrl: 'https://cdn.test/staff/1',
        },
        {
          id: 8,
          name: 'YOASOBI',
          malId: null,
          songs: 3,
          anime: 2,
          imageUrl: null,
        },
      ],
    })
  })

  it('browses every artist when the query is absent or blank', async () => {
    search.mockResolvedValue([])
    count.mockResolvedValue(0)

    await artistSearchService.search({ query: '  ', page: 2, limit: 5 })

    expect(search).toHaveBeenCalledWith({ page: 2, limit: 5 })
    expect(count).toHaveBeenCalledWith({})
  })

  it('applies the same normalized filters to the page and the count', async () => {
    search.mockResolvedValue([])
    count.mockResolvedValue(0)

    await artistSearchService.search({
      query: ' lisa ',
      page: 1,
      limit: 10,
      type: 'OP',
      minSongs: 3,
      provider: ['amazon', 'Spotify', 'spotify'],
      sort: 'songs',
    })

    const filters = {
      query: 'lisa',
      type: 'OP',
      minSongs: 3,
      provider: ['spotify', 'amazon'],
      sort: 'songs',
    }
    expect(search).toHaveBeenCalledWith({ ...filters, page: 1, limit: 10 })
    expect(count).toHaveBeenCalledWith(filters)
  })

  it('caches each filter combination under its own key', async () => {
    const { cacheSet } = await import('@lib/cache/cache-primitives')
    search.mockResolvedValue([])
    count.mockResolvedValue(0)

    await artistSearchService.search({ page: 1, limit: 10, type: 'OP' })
    await artistSearchService.search({ page: 1, limit: 10, type: 'ED' })
    await artistSearchService.search({
      page: 1,
      limit: 10,
      provider: ['apple'],
    })

    const keys = vi
      .mocked(cacheSet)
      .mock.calls.map(([key]) => key)
      .filter((key) => !key.endsWith(':stale'))
    expect(new Set(keys).size).toBe(3)
  })
})
