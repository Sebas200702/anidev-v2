/**
 * Unit tests for the search facet vocabulary resolver.
 *
 * @module domains/search/__tests__/services/search-facets-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const listGenreNames = vi.fn()

const cache = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
  withStaleCache: vi.fn(async (opts: { compute: () => Promise<unknown> }) => ({
    value: await opts.compute(),
    isStale: false,
  })),
}))
vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: cache.cacheGet,
  cacheSet: cache.cacheSet,
}))
vi.mock('@lib/cache/cache-store', () => ({
  withStaleCache: cache.withStaleCache,
}))
vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))
vi.mock('@search/repositories/search-facets', () => ({
  searchFacetsRepository: { listGenreNames },
}))

const { searchFacetsService } = await import('@search/services/search-facets')

const state = (over: Record<string, unknown> = {}) => ({
  type: 'anime' as const,
  genre: [] as string[],
  status: [] as string[],
  format: [] as string[],
  page: 1,
  ...over,
})

describe('searchFacetsService.resolveAnime', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    searchFacetsService.resetVocabulary()
    listGenreNames.mockResolvedValue([
      'Action',
      'Sci-Fi',
      'Slice of Life',
      'Josei',
      'Josei',
    ])
  })

  it('maps slugs back to the stored names', async () => {
    const result = await searchFacetsService.resolveAnime(
      state({
        genre: ['sci-fi', 'slice-of-life'],
        status: ['finished-airing'],
        format: ['tv'],
      })
    )
    expect(result).toEqual({
      ok: true,
      filters: {
        genre: ['Sci-Fi', 'Slice of Life'],
        status: ['Finished Airing'],
        type: ['TV'],
      },
    })
  })

  it('omits empty facets', async () => {
    const result = await searchFacetsService.resolveAnime(state())
    expect(result).toEqual({ ok: true, filters: {} })
  })

  it.each([
    ['genre', { genre: ['nope'] }],
    ['status', { status: ['paused'] }],
    ['format', { format: ['vhs'] }],
  ])('rejects an unknown %s so junk URLs 404', async (_k, over) => {
    expect(await searchFacetsService.resolveAnime(state(over))).toEqual({
      ok: false,
    })
  })

  it('reads the genre list once while memoized', async () => {
    await searchFacetsService.resolveAnime(state({ genre: ['action'] }))
    await searchFacetsService.resolveAnime(state({ genre: ['action'] }))
    expect(listGenreNames).toHaveBeenCalledTimes(1)
  })

  it('skips the database when no genre is requested', async () => {
    await searchFacetsService.resolveAnime(
      state({ status: ['finished-airing'] })
    )
    expect(listGenreNames).not.toHaveBeenCalled()
  })
})

describe('searchFacetsService.listGenres', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    searchFacetsService.resetVocabulary()
  })

  it('returns unique names sorted A–Z', async () => {
    listGenreNames.mockResolvedValue(['Sci-Fi', 'Action', 'Josei', 'Josei'])
    expect(await searchFacetsService.listGenres()).toEqual([
      'Action',
      'Josei',
      'Sci-Fi',
    ])
  })
})
