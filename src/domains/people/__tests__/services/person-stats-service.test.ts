import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as cacheModule from '@lib/cache'
import { asStaleCacheMock } from '@shared/__tests__/helpers/cache-mock'
import { expectStaleCacheWiring } from '@shared/__tests__/helpers/stale-cache'
import { CacheTtl } from '@lib/cache/config'

vi.mock('@lib/cache', () =>
  import('@shared/__tests__/helpers/cache-mock').then((m) =>
    m.computeOnlyStaleCacheModule()
  )
)
const cache = asStaleCacheMock(cacheModule)

const m = vi.hoisted(() => ({
  voiced: vi.fn(),
  decades: vi.fn(),
  positions: vi.fn(),
  languages: vi.fn(),
  names: vi.fn(),
}))
vi.mock('@people/repositories/person-stats', () => ({
  personStatsRepository: {
    countVoicedAnime: m.voiced,
    getAnimeByDecade: m.decades,
    getPositions: m.positions,
    getLanguages: m.languages,
    getAlternativeNames: m.names,
  },
}))

import {
  normalizeDecades,
  personStatsService,
} from '@people/services/person-stats'

beforeEach(() => {
  vi.clearAllMocks()
  m.voiced.mockResolvedValue(585)
  m.decades.mockResolvedValue([
    { decade: 2010, count: 299 },
    { decade: 2000, count: 97 },
  ])
  m.positions.mockResolvedValue([{ name: 'Director', count: 11 }])
  m.languages.mockResolvedValue([{ language: 'Japanese', count: 199 }])
  m.names.mockResolvedValue([' マモ ', ''])
})

describe('normalizeDecades', () => {
  it('merges repeats, drops empty decades and sorts oldest first', () => {
    expect(
      normalizeDecades([
        { decade: 2010, count: 3 },
        { decade: 1990, count: 0 },
        { decade: 2000, count: 1 },
        { decade: 2010, count: 2 },
      ])
    ).toEqual([
      { decade: 2000, count: 1 },
      { decade: 2010, count: 5 },
    ])
  })
})

describe('personStatsService.getStats', () => {
  it('aggregates the repository reads and caches them under a stats key', async () => {
    const result = await personStatsService.getStats(65)
    expect(result.value).toEqual({
      voicedAnime: 585,
      animeByDecade: [
        { decade: 2000, count: 97 },
        { decade: 2010, count: 299 },
      ],
      positions: [{ name: 'Director', count: 11 }],
      languages: [{ language: 'Japanese', count: 199 }],
      alternativeNames: ['マモ'],
    })
    await expectStaleCacheWiring(cache.withStaleCache, cache, {
      key: 'people:person:stats:65',
      ttlSeconds: CacheTtl.Long,
      staleTtlSeconds: CacheTtl.Stale,
    })
  })
})
