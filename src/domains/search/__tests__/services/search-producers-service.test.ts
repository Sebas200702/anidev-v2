/**
 * Tests for {@link searchProducersService}.
 *
 * @module domains/search/__tests__/services/search-producers-service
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
const { withProducerCache } = vi.hoisted(() => ({
  withProducerCache: vi.fn(),
}))
vi.mock('@search/repositories/search-producers', () => ({
  searchProducersRepository: repository,
}))
vi.mock('@producer/cache/producer-cache', () => ({ withProducerCache }))

const { searchProducersService } = await import(
  '@search/services/search-producers'
)

const query = { query: 'pierrot', page: 1, limit: 10 }

describe('searchProducersService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    withProducerCache.mockImplementation(async (_key, compute) => ({
      value: await compute(),
      isStale: false,
    }))
    for (const list of [repository.getStudios, repository.getMagazines])
      list.mockResolvedValue([])
    for (const count of [repository.countStudios, repository.countMagazines])
      count.mockResolvedValue(0)
  })

  it('returns a cached page of anime companies', async () => {
    const card = {
      malId: 1,
      name: 'Studio Pierrot',
      works: 334,
      established: 'May, 1979',
      role: 'studio',
    }
    repository.getStudios.mockResolvedValue([
      { ...card, hasLogo: true },
      { ...card, malId: 2, hasLogo: false },
    ])
    repository.countStudios.mockResolvedValue(3)

    const result = await searchProducersService.searchStudios(query)

    expect(repository.getStudios).toHaveBeenCalledWith(query)
    expect(result).toEqual({
      value: {
        list: [
          { ...card, imageUrl: '/media/studio/1/logo' },
          { ...card, malId: 2, imageUrl: null },
        ],
        total: 3,
      },
      isStale: false,
    })
    expect(withProducerCache.mock.calls[0]?.[0]).toMatch(/studios.*pierrot/)
  })

  it('maps magazines with their top manga and no publisher', async () => {
    repository.getMagazines.mockResolvedValue([
      {
        malId: 11,
        name: 'LaLa',
        works: 265,
        topMangaId: 1,
        topMangaTitle: 'Natsume Yuujinchou',
        hasLogo: true,
      },
      {
        malId: 2,
        name: 'X',
        works: 0,
        topMangaId: null,
        topMangaTitle: null,
        hasLogo: false,
      },
    ])
    repository.countMagazines.mockResolvedValue(2)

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
          imageUrl: '/media/studio/11/logo',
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
    expect(withProducerCache.mock.calls[0]?.[0]).toMatch(/magazines.*lala/)
  })
})
