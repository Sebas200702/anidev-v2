/**
 * Unit tests for the per-catalog facet resolution of the search page.
 *
 * @module domains/search/__tests__/services/search-facets-catalogs
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const listGenreNames = vi.fn()
const listDemographicNames = vi.fn()
const listProducerNames = vi.fn()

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
  searchFacetsRepository: {
    listGenreNames,
    listDemographicNames,
    listProducerNames,
  },
}))

const { searchFacetsService } = await import('@search/services/search-facets')

const state = (over: Record<string, unknown>) => ({
  type: 'anime' as const,
  genre: [] as string[],
  status: [] as string[],
  format: [] as string[],
  page: 1,
  ...over,
})

describe('searchFacetsService.resolve', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    searchFacetsService.resetVocabulary()
    listGenreNames.mockResolvedValue(['Action', 'Slice of Life'])
    listDemographicNames.mockResolvedValue(['Shounen', 'Seinen'])
    listProducerNames.mockResolvedValue(new Map())
  })

  it('resolves anime demographics to stored names', async () => {
    const result = await searchFacetsService.resolve(
      state({ demo: ['shounen'] })
    )
    expect(result).toEqual({ ok: true, filters: { demographic: ['Shounen'] } })
  })

  it('resolves manga formats, statuses, genres and demographics', async () => {
    const result = await searchFacetsService.resolve(
      state({
        type: 'manga',
        format: ['light-novel'],
        status: ['currently-publishing'],
        genre: ['slice-of-life'],
        demo: ['seinen'],
      })
    )
    expect(result).toEqual({
      ok: true,
      filters: {
        type: ['light_novel'],
        status: ['currently_publishing'],
        genre: ['Slice of Life'],
        demographic: ['Seinen'],
      },
    })
  })

  it('rejects an anime-only format on manga', async () => {
    const result = await searchFacetsService.resolve(
      state({ type: 'manga', format: ['tv'] })
    )
    expect(result).toEqual({ ok: false })
  })

  it('resolves dub languages for characters and staff', async () => {
    const result = await searchFacetsService.resolve(
      state({ type: 'staff', lang: ['japanese', 'portuguese-br'] })
    )
    expect(result).toEqual({
      ok: true,
      filters: { language: ['Japanese', 'Portuguese (BR)'] },
    })
  })

  it('rejects an unknown language', async () => {
    const result = await searchFacetsService.resolve(
      state({ type: 'characters', lang: ['klingon'] })
    )
    expect(result).toEqual({ ok: false })
  })

  it('skips catalogs without resolvable facets', async () => {
    const result = await searchFacetsService.resolve(
      state({ type: 'music', format: ['op'] })
    )
    expect(result).toEqual({ ok: true, filters: {} })
    expect(listGenreNames).not.toHaveBeenCalled()
  })
})

describe('searchFacetsService.listGenres', () => {
  it('leaves adult genres out of browse lists', async () => {
    searchFacetsService.resetVocabulary()
    listGenreNames.mockResolvedValue(['Hentai', 'Action', 'Erotica'])
    expect(await searchFacetsService.listGenres()).toEqual(['Action'])
  })
})

describe('searchFacetsService.resolve — company names', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    searchFacetsService.resetVocabulary()
  })

  it('names studios as anime companies and magazines as magazines', async () => {
    listProducerNames.mockImplementation(
      async (_ids, kind) =>
        new Map([[11, kind === 'studio' ? 'Madhouse' : 'LaLa']])
    )
    const anime = await searchFacetsService.resolve(
      state({ producer: [11, 99] })
    )
    expect(anime).toEqual({
      ok: true,
      filters: { producer: ['Madhouse', 'Studio #99'] },
    })
    const manga = await searchFacetsService.resolve(
      state({ type: 'manga', magazine: [11] })
    )
    expect(manga).toEqual({ ok: true, filters: { magazine: ['LaLa'] } })
  })

  it('falls back to ids when the names cannot be read', async () => {
    listProducerNames.mockRejectedValue(new Error('down'))
    const result = await searchFacetsService.resolve(state({ producer: [11] }))
    expect(result).toEqual({ ok: true, filters: { producer: ['Studio #11'] } })
  })
})
