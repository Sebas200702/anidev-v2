import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cache } from '@/test-utils/compute-only-cache-env'
import { expectStaleCacheWiring } from '@shared/__tests__/helpers/stale-cache'
import { CacheTtl } from '@lib/cache/config'

const m = vi.hoisted(() => ({
  search: vi.fn(),
  count: vi.fn(),
  getPerson: vi.fn(),
  getCounts: vi.fn(),
  getLinks: vi.fn(),
  getVoices: vi.fn(),
  countVoices: vi.fn(),
  getCredits: vi.fn(),
  countCredits: vi.fn(),
  getArtistIds: vi.fn(),
  getMusicList: vi.fn(),
  getStaffFacts: vi.fn(async () => [] as { kind: string; value: string }[]),
  getCreditTitles: vi.fn(async () => []),
}))
vi.mock('@people/repositories/notable-works', () => ({
  notableWorksRepository: { getCreditTitles: m.getCreditTitles },
}))
vi.mock('@people/repositories/entity-facts', () => ({
  entityFactsRepository: {
    getStaffFacts: m.getStaffFacts,
    getStaffIds: async () => [],
    getCharacterFacts: async () => [],
    getCharacterIds: async () => [],
  },
}))
vi.mock('@people/repositories/person-search', () => ({
  personSearchRepository: { search: m.search, count: m.count },
}))
vi.mock('@people/repositories/person-profile', () => ({
  personProfileRepository: {
    getPerson: m.getPerson,
    getCounts: m.getCounts,
    getLinks: m.getLinks,
  },
}))
vi.mock('@people/repositories/person-voices', () => ({
  personVoicesRepository: { getVoices: m.getVoices, count: m.countVoices },
}))
vi.mock('@people/repositories/person-credits', () => ({
  personCreditsRepository: {
    getCredits: m.getCredits,
    count: m.countCredits,
    getArtistIds: m.getArtistIds,
  },
}))
vi.mock('@media/services/picture-credit', () => ({
  findPictureCredit: async () => null,
}))
vi.mock('@music/services/music-list', () => ({
  musicListService: { getMusicList: m.getMusicList },
}))

await vi.hoisted(() => import('@/test-utils/compute-only-cache-env'))

const { personService } = await import('@people/services/person')

const counts = { voices: 1, animeCredits: 0, mangaCredits: 0, music: 0 }
const page = { page: 1, limit: 20 }

beforeEach(() => {
  vi.clearAllMocks()
  m.getPerson.mockResolvedValue({
    malId: 5,
    name: 'Kanno',
    favorites: null,
    givenName: null,
    familyName: null,
    birthday: null,
    gender: null,
    about: null,
  })
  m.getCounts.mockResolvedValue(counts)
  m.getLinks.mockResolvedValue([])
})

describe('personService', () => {
  it('searches and maps cards', async () => {
    m.search.mockResolvedValue([{ malId: 5, name: 'Kanno', favorites: 1 }])
    m.count.mockResolvedValue(1)
    const { value } = await personService.search({ query: 'ka', ...page })
    expect(value.list[0].imageUrl).toBe('https://cdn.test/staff/5')
  })

  it('maps the profile with counts', async () => {
    const { value } = await personService.getProfile(5)
    expect(value.counts).toEqual(counts)
  })

  it('reads the credit titles only for a person with notable works', async () => {
    await personService.getProfile(5)
    expect(m.getCreditTitles).not.toHaveBeenCalled()
    m.getStaffFacts.mockResolvedValueOnce([
      { kind: 'notable_work', value: 'Cowboy Bebop' },
    ])
    const { value } = await personService.getProfile(5)
    expect(m.getCreditTitles).toHaveBeenCalledWith(5)
    expect(value.notableWorks).toEqual({ cards: [], others: ['Cowboy Bebop'] })
  })

  it('throws PERSON_NOT_FOUND before any list', async () => {
    m.getPerson.mockResolvedValue(undefined)
    await expect(personService.getVoices(9, page)).rejects.toMatchObject({
      code: 'PERSON_NOT_FOUND',
    })
    expect(m.getVoices).not.toHaveBeenCalled()
  })

  it('lists voices with the language filter', async () => {
    m.getVoices.mockResolvedValue([])
    m.countVoices.mockResolvedValue(0)
    await personService.getVoices(5, { ...page, language: 'English' })
    expect(m.countVoices).toHaveBeenCalledWith(5, 'English')
  })

  it('lists credits of a medium', async () => {
    m.getCredits.mockResolvedValue([
      { medium: 'manga', malId: 2, title: 'Monster', positions: ['Story'] },
    ])
    m.countCredits.mockResolvedValue(1)
    const { value } = await personService.getCredits(5, {
      ...page,
      medium: 'manga',
    })
    expect(value.list[0].imageUrl).toBe('https://cdn.test/manga/2')
  })

  it('lists music through the linked artists', async () => {
    m.getArtistIds.mockResolvedValue([3])
    m.getMusicList.mockResolvedValue({
      value: { list: [], total: 0 },
      isStale: false,
    })
    await personService.getMusic(5, page)
    expect(m.getMusicList).toHaveBeenCalledWith(page, { artistIds: [3] })
  })
})

describe('personService cache wiring', () => {
  it('caches the profile for a day under the person id', async () => {
    await personService.getProfile(5)
    await expectStaleCacheWiring(cache.withStaleCache, cache, {
      key: 'people:person:profile:v6:5',
      ttlSeconds: CacheTtl.Long,
      staleTtlSeconds: CacheTtl.Stale,
    })
  })

  it('caches voices under a view key carrying the person and filters', async () => {
    m.getVoices.mockResolvedValue([])
    m.countVoices.mockResolvedValue(0)
    await personService.getVoices(5, { ...page, language: 'English' })
    // The profile existence check runs first; the voices page is the last call.
    const last = cache.withStaleCache.mock.calls.length - 1
    await expectStaleCacheWiring(
      cache.withStaleCache,
      cache,
      {
        key: 'people:person:voices:v4:{"language":"English","limit":20,"malId":5,"page":1}',
        ttlSeconds: CacheTtl.Medium,
        staleTtlSeconds: CacheTtl.Stale,
      },
      last
    )
  })
})
