import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const cache = await vi.hoisted(() =>
  import('@/test-utils/cache-store-mock').then((m) => m.computeOnlyCacheStore())
)
vi.mock('@lib/cache/cache-primitives', () => cache.primitives)
vi.mock('@lib/cache/cache-store', () => cache.store)

const m = vi.hoisted(() => ({
  getProducer: vi.fn(),
  getNames: vi.fn(),
  getMagazine: vi.fn(),
  getFacts: vi.fn(),
  getExternalIds: vi.fn(),
  getLinks: vi.fn(),
}))
vi.mock('@media/repositories/magazine-media', () => ({
  magazineMediaRepository: { getMediaByMagazineId: vi.fn(async () => []) },
}))
vi.mock('@producer/repositories/producer-details', () => ({
  producerDetailsRepository: { getProducer: m.getProducer },
}))
vi.mock('@producer/repositories/producer-names', () => ({
  producerNamesRepository: { getNames: m.getNames },
}))
vi.mock('@producer/repositories/magazine-details', () => ({
  magazineDetailsRepository: {
    getMagazine: m.getMagazine,
    getFacts: m.getFacts,
    getExternalIds: m.getExternalIds,
    getLinks: m.getLinks,
  },
}))
vi.mock('@producer/repositories/producer-magazine-stats', () => ({
  producerMagazineStatsRepository: {
    getStatusCounts: vi.fn(async () => [{ status: 'Finished', series: 2 }]),
    getTopGenres: vi.fn(async () => []),
  },
}))
vi.mock('@manga/services/manga-list', () => ({
  mangaListService: {
    getMangaList: vi.fn(async () => ({ value: { list: [], total: 0 } })),
  },
}))
vi.mock('@manga/services/manga-backdrop', () => ({
  mangaBackdropService: { getSeriesBackdropUrl: vi.fn() },
}))

const { producerMagazineService } = await import(
  '@producer/services/producer-magazine'
)

const company = {
  malId: 1,
  established: 'May 1979',
  about: 'A studio',
  website: 'https://studio.example',
  nameNative: null,
  publisher: null,
  demographic: null,
}
const magazine = {
  malId: 1,
  name: 'Big Comic',
  nameNative: 'ビッグ',
  publisher: 'Shogakukan',
  demographic: 'Seinen',
  established: null,
  website: 'https://mag.example',
}

const load = async () =>
  (await producerMagazineService.getMagazinePage(1)).value

beforeEach(() => {
  vi.clearAllMocks()
  m.getProducer.mockResolvedValue(company)
  m.getNames.mockResolvedValue([
    { title: 'Pierrot', type: 'Default', isMagazine: false },
    { title: 'Big Comic Original', type: 'Default', isMagazine: true },
  ])
  m.getMagazine.mockResolvedValue(magazine)
  m.getFacts.mockResolvedValue([{ kind: 'alias', value: 'BC' }])
  m.getExternalIds.mockResolvedValue([])
  m.getLinks.mockResolvedValue([])
})

describe('magazine page', () => {
  it('shows the magazine row on a shared id', async () => {
    const page = await load()
    expect(page).toMatchObject({
      name: 'Big Comic',
      slug: 'big-comic',
      nativeName: 'ビッグ',
      publisher: 'Shogakukan',
      demographic: 'Seinen',
      established: null,
      facts: { alias: ['BC'] },
    })
    expect(page.links.map(({ href }) => href)).toEqual(['https://mag.example'])
    expect(page).toHaveProperty('logoUrl', null)
  })

  it('falls back to the title without any company data', async () => {
    m.getMagazine.mockResolvedValue(undefined)
    m.getFacts.mockResolvedValue([])
    const page = await load()
    expect(page).toMatchObject({
      name: 'Big Comic Original',
      established: null,
      publisher: null,
      links: [],
      facts: {},
    })
  })

  it('keeps the magazine-only publisher before the copy', async () => {
    m.getMagazine.mockResolvedValue(undefined)
    m.getProducer.mockResolvedValue({ ...company, publisher: 'Kadokawa' })
    m.getNames.mockResolvedValue([
      { title: 'Comic Gene', type: 'Default', isMagazine: true },
    ])
    const page = await load()
    expect(page).toMatchObject({ publisher: 'Kadokawa', established: null })
  })

  it('shows a magazine that has no producer row', async () => {
    m.getProducer.mockResolvedValue(undefined)
    m.getNames.mockResolvedValue([])
    expect((await load()).name).toBe('Big Comic')
  })

  it('is not found without a row or a title', async () => {
    m.getMagazine.mockResolvedValue(undefined)
    m.getNames.mockResolvedValue([])
    await expect(load()).rejects.toMatchObject({ code: 'PRODUCER_NOT_FOUND' })
  })
})
