/**
 * Filters, browse mode and cache keys of the character / staff search
 * services.
 *
 * @module domains/people/__tests__/services/people-search-filters
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { expectStaleCacheWiring } from '@shared/__tests__/helpers/stale-cache'
import { CacheTtl } from '@lib/cache/config'

const cache = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
  withStaleCache: vi.fn(
    async (opts: { key: string; compute: () => Promise<unknown> }) => ({
      value: await opts.compute(),
      isStale: false,
    })
  ),
}))
vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: cache.cacheGet,
  cacheSet: cache.cacheSet,
}))
vi.mock('@lib/cache/cache-store', () => ({
  withStaleCache: cache.withStaleCache,
}))
vi.mock('@media/mappers/media-url', () =>
  import('@shared/__tests__/helpers/media-url-mock').then((m) =>
    m.mediaUrlModule()
  )
)

const m = vi.hoisted(() => ({
  searchCharacters: vi.fn(),
  countCharacters: vi.fn(),
  searchPeople: vi.fn(),
  countPeople: vi.fn(),
}))
vi.mock('@people/repositories/character-search', () => ({
  characterSearchRepository: {
    search: m.searchCharacters,
    count: m.countCharacters,
  },
}))
vi.mock('@people/repositories/person-search', () => ({
  personSearchRepository: { search: m.searchPeople, count: m.countPeople },
}))
vi.mock('@music/services/music-list', () => ({ musicListService: {} }))
vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent', DATABASE_URL: 'postgres://t' },
}))
vi.mock('@db/client', () => ({ db: {} }))

const { characterService } = await import('@people/services/character')
const { personService } = await import('@people/services/person')

const page = { page: 1, limit: 20 }
const lastCall = () => cache.withStaleCache.mock.calls.length - 1
const expectKey = (key: string, index = lastCall()) =>
  expectStaleCacheWiring(
    cache.withStaleCache,
    cache,
    { key, ttlSeconds: CacheTtl.Medium, staleTtlSeconds: CacheTtl.Stale },
    index
  )

beforeEach(() => {
  vi.clearAllMocks()
  for (const search of [m.searchCharacters, m.searchPeople])
    search.mockResolvedValue([])
  for (const count of [m.countCharacters, m.countPeople])
    count.mockResolvedValue(0)
})

describe('characterService.search filters', () => {
  it('browses and counts with the same filters', async () => {
    const query = {
      ...page,
      role: ['Main' as const],
      language: ['English'],
      sort: 'name' as const,
    }
    await characterService.search(query)
    expect(m.searchCharacters).toHaveBeenCalledWith(query)
    expect(m.countCharacters).toHaveBeenCalledWith({
      role: ['Main'],
      language: ['English'],
    })
  })

  it('keys filtered searches by normalized filters', async () => {
    await characterService.search({
      ...page,
      role: ['Supporting', 'Main', 'Main'],
      language: ['English', 'Japanese'],
      sort: 'relevance',
    })
    await expectKey(
      'people:character:search:v4:{"language":["English","Japanese"],"limit":20,"page":1,"role":["Main","Supporting"]}',
      0
    )
    expect((cache.withStaleCache.mock.calls[1][0] as { key: string }).key).toBe(
      'people:character:browse-count:v2:{"language":["English","Japanese"],"role":["Main","Supporting"]}'
    )
  })
})

describe('personService.search filters', () => {
  it('browses and counts with the same filters', async () => {
    const query = {
      ...page,
      kind: 'voice-actor' as const,
      language: ['Japanese'],
      decade: 1990,
      sort: 'favorites' as const,
    }
    await personService.search(query)
    expect(m.searchPeople).toHaveBeenCalledWith(query)
    expect(m.countPeople).toHaveBeenCalledWith({
      kind: 'voice-actor',
      language: ['Japanese'],
      decade: 1990,
    })
  })

  it('keeps the plain search key and varies it by the filters', async () => {
    await personService.search({ query: 'ka', ...page })
    await expectKey(
      'people:person:search:v3:{"limit":20,"page":1,"query":"ka"}'
    )
    await personService.search({ ...page, decade: 1980, sort: 'name' })
    await expectKey(
      'people:person:search:v3:{"decade":1980,"limit":20,"page":1,"sort":"name"}'
    )
  })
})
