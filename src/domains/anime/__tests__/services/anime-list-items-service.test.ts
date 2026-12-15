/**
 * Tests for {@link animeListService.getAnimeListItems} (list-only path).
 *
 * @module domains/anime/__tests__/services/anime-list-items-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@lib/cache', () =>
  import('@shared/__tests__/helpers/cache-mock').then((m) =>
    m.staleCacheModule()
  )
)
vi.mock('@lib/cache/config', () => ({
  CacheTtl: { Stale: 1, Medium: 2, Long: 3 },
}))
vi.mock('@anime/cache/anime-list', () => ({
  animeListCache: {
    key: () => 'k',
    totalKey: () => 'tk',
    get: vi.fn(),
    set: vi.fn(),
  },
}))
vi.mock('@anime/mappers/anime-filters', () => ({
  mapAnimeFilters: (p: Record<string, unknown>) => ({ ...p, mapped: true }),
}))

const { getAnimeList, getAnimeListCount } = vi.hoisted(() => ({
  getAnimeList: vi.fn(),
  getAnimeListCount: vi.fn(),
}))
vi.mock('@anime/repositories/anime-list', () => ({
  animeListRepository: { getAnimeList, getAnimeListCount },
}))
vi.mock('@anime/mappers/anime-card', () => ({
  mapAnimeListToCards: ({ animeList }: { animeList: unknown[] }) =>
    animeList.map((a) => ({ card: a })),
}))

import * as cacheModule from '@lib/cache'
import { asStaleCacheMock } from '@shared/__tests__/helpers/cache-mock'
import { animeListService } from '@anime/services/anime-list'

describe('animeListService.getAnimeListItems', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getAnimeList.mockResolvedValue([{ malId: 1 }, { malId: 2 }])
    getAnimeListCount.mockResolvedValue(2)
  })

  it('never runs the count query', async () => {
    await animeListService.getAnimeListItems({ page: '1' } as never)

    expect(getAnimeList).toHaveBeenCalledWith(
      expect.objectContaining({ parentalVariant: 'safe', mapped: true })
    )
    expect(getAnimeListCount).not.toHaveBeenCalled()
  })

  it('returns the same items as the full list path', async () => {
    const full = await animeListService.getAnimeList({ page: '1' } as never)
    const items = await animeListService.getAnimeListItems({
      page: '1',
    } as never)

    expect(items.value).toEqual(full.value.list)
  })

  it('uses its own cache key namespace', async () => {
    await animeListService.getAnimeListItems({ page: '1' } as never)

    const { key, staleKey } =
      asStaleCacheMock(cacheModule).withStaleCache.mock.calls[0][0]
    expect(key).toBe('k:items')
    expect(staleKey).toBe('k:items:stale')
  })

  it('keeps shelf pools for CacheTtl.Long (cold theme misses)', async () => {
    await animeListService.getAnimeListItems({ page: '1' } as never)

    expect(asStaleCacheMock(cacheModule).cacheSet).toHaveBeenCalledWith(
      'k:items',
      expect.anything(),
      { ttlSeconds: 3 }
    )
  })
})
