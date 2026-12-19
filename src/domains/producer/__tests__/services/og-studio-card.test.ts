import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    SENTRY_DSN: undefined,
    APP_BASE_URL: 'http://localhost',
  },
}))
const mocks = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  getProducer: vi.fn(),
  getNames: vi.fn(),
  getSummary: vi.fn(),
  hasLogo: vi.fn(),
  getAnimeList: vi.fn(),
  getBackdropUrl: vi.fn(),
  perYear: vi.fn(),
  topGenres: vi.fn(),
}))
vi.mock('@lib/cache/cache-primitives', () => ({ cacheGet: mocks.cacheGet }))
vi.mock('@producer/repositories/producer-details', () => ({
  producerDetailsRepository: { getProducer: mocks.getProducer },
}))
vi.mock('@producer/repositories/producer-names', () => ({
  producerNamesRepository: { getNames: mocks.getNames },
}))
vi.mock('@producer/repositories/producer-studio-stats', () => ({
  producerStudioStatsRepository: {
    getSummary: mocks.getSummary,
    getAnimePerYear: mocks.perYear,
    getTopGenres: mocks.topGenres,
  },
}))
vi.mock('@producer/repositories/producer-logo', () => ({
  producerLogoRepository: { hasLogo: mocks.hasLogo },
}))
vi.mock('@anime/services/anime-list', () => ({
  animeListService: { getAnimeList: mocks.getAnimeList },
}))
vi.mock('@anime/services/anime-backdrop', () => ({
  animeBackdropService: { getBackdropUrl: mocks.getBackdropUrl },
}))

const { ogStudioCardService } = await import(
  '@producer/services/og-studio-card'
)

beforeEach(() => {
  vi.clearAllMocks()
  mocks.cacheGet.mockResolvedValue(null)
  mocks.getProducer.mockResolvedValue({ established: 'May, 1979' })
  mocks.getNames.mockResolvedValue([
    { title: 'Pierrot', type: 'Default', isMagazine: false },
  ])
  mocks.getSummary.mockResolvedValue({ anime: 291, avgScore: 6.8 })
  mocks.hasLogo.mockResolvedValue(false)
  mocks.getAnimeList.mockResolvedValue({
    value: { list: [{ malId: 20 }, { malId: 21 }] },
  })
  mocks.getBackdropUrl.mockResolvedValue('/media/anime/20/banner')
})

describe('ogStudioCardService.getCard', () => {
  it('costs no query when the page cached the studio', async () => {
    mocks.cacheGet.mockResolvedValue({ name: 'Pierrot' })
    expect(await ogStudioCardService.getCard(1)).toEqual({ name: 'Pierrot' })
    expect(mocks.getProducer).not.toHaveBeenCalled()
  })

  it('skips the year histogram and the genre ranking the card never draws', async () => {
    const card = await ogStudioCardService.getCard(1)
    expect(mocks.perYear).not.toHaveBeenCalled()
    expect(mocks.topGenres).not.toHaveBeenCalled()
    expect(card).toMatchObject({
      name: 'Pierrot',
      established: 'May 1979',
      backdropUrl: '/media/anime/20/banner',
    })
    expect(mocks.getAnimeList).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 1,
        sort: 'popularity',
        producer: '1',
        producerRole: 'studio',
      })
    )
    expect(mocks.getBackdropUrl).toHaveBeenCalledWith([20, 21])
  })

  it('throws not found without a company name or studio work', async () => {
    mocks.getSummary.mockResolvedValue({ anime: 0, avgScore: null })
    await expect(ogStudioCardService.getCard(1)).rejects.toMatchObject({
      code: 'PRODUCER_NOT_FOUND',
    })
  })
})
