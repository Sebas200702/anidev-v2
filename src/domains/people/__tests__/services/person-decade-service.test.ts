import { beforeEach, describe, expect, it, vi } from 'vitest'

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

const m = vi.hoisted(() => ({ getAnimeInDecade: vi.fn() }))
vi.mock('@people/repositories/person-decade-anime', () => ({
  personDecadeAnimeRepository: { getAnimeInDecade: m.getAnimeInDecade },
}))

import { personDecadeService } from '@people/services/person-decade'

beforeEach(() => {
  vi.clearAllMocks()
  m.getAnimeInDecade.mockResolvedValue([
    {
      medium: 'anime',
      malId: 5,
      title: 'Cowboy Bebop',
      year: 1998,
      score: 8.7,
      positions: ['Spike Spiegel'],
    },
  ])
})

describe('personDecadeService.getAnime', () => {
  it('maps the voiced anime of one decade into credits with an image', async () => {
    const { value } = await personDecadeService.getAnime(65, 1990, 24, 48)
    expect(m.getAnimeInDecade).toHaveBeenCalledWith(65, 1990, 24, 48)
    expect(value[0]).toMatchObject({
      malId: 5,
      title: 'Cowboy Bebop',
      positions: ['Spike Spiegel'],
    })
    expect(value[0].imageUrl).toContain('5')
  })
})
