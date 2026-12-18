/**
 * Tests for {@link animeListService.getAnimeListItems} (list-only path).
 *
 * @module domains/anime/__tests__/services/anime-list-items-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: vi.fn(async () => null),
  cacheSet: vi.fn(async () => undefined),
  cacheDel: vi.fn(async () => undefined),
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

import { cacheSet } from '@lib/cache/cache-primitives'
import { CacheTtl } from '@lib/cache/config'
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

    const keys = vi.mocked(cacheSet).mock.calls.map(([key]) => key)
    expect(keys).toEqual([
      expect.stringMatching(/^anime:list:v\d+:.*:items$/),
      expect.stringMatching(/^anime:list:v\d+:.*:items:stale$/),
    ])
  })

  it('keeps shelf pools for CacheTtl.Long (cold theme misses)', async () => {
    await animeListService.getAnimeListItems({ page: '1' } as never)

    expect(cacheSet).toHaveBeenCalledWith(
      expect.stringMatching(/:items$/),
      expect.anything(),
      { ttlSeconds: CacheTtl.Long }
    )
  })
})
