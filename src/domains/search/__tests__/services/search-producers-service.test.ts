/**
 * Tests for {@link searchProducersService}.
 *
 * @module domains/search/__tests__/services/search-producers-service
 */
import { describe, expect, it, vi } from 'vitest'
import {
  producersQuery,
  resetProducersRepositoryEachTest,
} from '@search/__tests__/fixtures/search-producers-mocks'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const repository = await vi.hoisted(async () =>
  (
    await import('@search/__tests__/fixtures/search-producers-mocks')
  ).createProducersRepositoryMock()
)
const cache = await vi.hoisted(() =>
  import('@/test-utils/cache-store-mock').then((m) => m.computeOnlyCacheStore())
)
vi.mock('@lib/cache/cache-primitives', () => cache.primitives)
vi.mock('@lib/cache/cache-store', () => cache.store)
vi.mock('@search/repositories/search-producers', () => ({
  searchProducersRepository: repository,
}))

const { searchProducersService } = await import(
  '@search/services/search-producers'
)

const query = producersQuery

describe('searchProducersService', () => {
  resetProducersRepositoryEachTest(repository)

  it('returns a cached page of anime companies', async () => {
    const card = {
      malId: 1,
      name: 'Studio Pierrot',
      works: 334,
      established: 'May, 1979',
      role: 'studio',
    }
    repository.getStudios.mockResolvedValue([
      { ...card, hasLogo: true, total: 3 },
      { ...card, malId: 2, hasLogo: false, total: 3 },
    ])

    const result = await searchProducersService.searchStudios(query)

    expect(repository.getStudios).toHaveBeenCalledWith(query)
    expect(result).toEqual({
      value: {
        list: [
          { ...card, imageUrl: '/media/studio/1/logo?r=2' },
          { ...card, malId: 2, imageUrl: null },
        ],
        total: 3,
      },
      isStale: false,
    })
    expect(cache.withStaleCache.mock.calls[0]?.[0].key).toMatch(
      /studios.*pierrot/
    )
  })

  it('takes the total from the page rows, without a count query', async () => {
    repository.getMagazines.mockResolvedValue([{ malId: 1, total: 9 }])

    const { value } = await searchProducersService.searchMagazines(query)

    expect(value.total).toBe(9)
    expect(value.list[0]).not.toHaveProperty('total')
    expect(repository.countMagazines).not.toHaveBeenCalled()
  })

  it('counts apart only for an empty page past the first', async () => {
    repository.countStudios.mockResolvedValue(7)

    const first = await searchProducersService.searchStudios(query)
    const past = await searchProducersService.searchStudios({
      ...query,
      page: 3,
    })

    expect(first.value.total).toBe(0)
    expect(past.value.total).toBe(7)
    expect(repository.countStudios).toHaveBeenCalledTimes(1)
  })

  it('maps magazines with their top manga and no publisher', async () => {
    repository.getMagazines.mockResolvedValue([
      {
        malId: 11,
        name: 'LaLa',
        works: 265,
        topMangaId: 1,
        topMangaTitle: 'Natsume Yuujinchou',
        total: 2,
      },
      {
        malId: 2,
        name: 'X',
        works: 0,
        topMangaId: null,
        topMangaTitle: null,
        total: 2,
      },
    ])

    const { value } = await searchProducersService.searchMagazines({
      ...query,
      query: 'lala',
    })

    expect(value).toEqual({
      list: [
        {
          malId: 11,
          name: 'LaLa',
          works: 265,
          publisher: null,
          topManga: { malId: 1, title: 'Natsume Yuujinchou' },
          imageUrl: null,
        },
        {
          malId: 2,
          name: 'X',
          works: 0,
          publisher: null,
          topManga: null,
          imageUrl: null,
        },
      ],
      total: 2,
    })
    expect(cache.withStaleCache.mock.calls[0]?.[0].key).toMatch(
      /magazines.*lala/
    )
  })
})
