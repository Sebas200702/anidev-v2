/**
 * Unit tests for the cached popular-genres lookup.
 *
 * @module domains/search/__tests__/services/search-facets-popular-genres
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const listPopularGenres = vi.fn()
const wrapStale = vi.fn()

vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))
vi.mock('@search/cache/search-facets', () => ({
  facetCountsCache: { wrapStale: vi.fn() },
  popularGenresCache: { wrapStale },
}))
vi.mock('@search/repositories/search-facets', () => ({
  searchFacetsRepository: { listPopularGenres, listGenreNames: vi.fn() },
}))

const { searchFacetsService } = await import('@search/services/search-facets')

describe('searchFacetsService.listPopularGenres', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('serves a cache hit without touching the database', async () => {
    wrapStale.mockResolvedValue({
      value: [{ name: 'Action', count: 9 }],
      isStale: false,
    })

    await expect(searchFacetsService.listPopularGenres(8)).resolves.toEqual([
      { name: 'Action', count: 9 },
    ])
    expect(wrapStale).toHaveBeenCalledWith(8, expect.any(Function))
    expect(listPopularGenres).not.toHaveBeenCalled()
  })

  it('computes from the repository, hiding adult genres, on a miss', async () => {
    listPopularGenres.mockResolvedValue([{ name: 'Comedy', count: 4 }])
    wrapStale.mockImplementation(async (_limit, compute) => ({
      value: await compute(),
      isStale: false,
    }))

    await searchFacetsService.listPopularGenres(3)

    expect(listPopularGenres).toHaveBeenCalledWith(3, expect.any(Array))
  })
})
