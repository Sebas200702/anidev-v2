/**
 * Tests for {@link mangaListService.getMangaListItems} (list-only path).
 *
 * @module domains/manga/__tests__/services/manga-list-items-service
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
vi.mock('@manga/cache/manga-list/cache', () => ({
  mangaListCache: { key: () => 'k', get: vi.fn(), set: vi.fn() },
}))
vi.mock('@manga/mappers/manga-mapper', () => ({
  mapMangaCard: (work: any) => ({ malId: work.malId, card: true }),
}))

const { getList, getCount } = vi.hoisted(() => ({
  getList: vi.fn(),
  getCount: vi.fn(),
}))
vi.mock('@manga/repositories/manga-list', () => ({
  mangaListRepository: { getMangaList: getList, countMangaList: getCount },
}))

import * as cacheModule from '@lib/cache'
import { asStaleCacheMock } from '@shared/__tests__/helpers/cache-mock'
import { mangaListService } from '@manga/services/manga-service'

describe('mangaListService.getMangaListItems', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getList.mockResolvedValue([{ malId: 1 }, { malId: 2 }])
    getCount.mockResolvedValue(2)
  })

  it('never runs the count query', async () => {
    await mangaListService.getMangaListItems({} as any)

    expect(getList).toHaveBeenCalledWith(
      expect.objectContaining({ parentalVariant: 'safe' })
    )
    expect(getCount).not.toHaveBeenCalled()
  })

  it('returns the same items as the full list path', async () => {
    const full = await mangaListService.getMangaList({} as any)
    const items = await mangaListService.getMangaListItems({} as any)

    expect(items.value).toEqual(full.value.list)
  })

  it('uses its own cache key namespace', async () => {
    await mangaListService.getMangaListItems({} as any)

    const { key, staleKey } =
      asStaleCacheMock(cacheModule).withStaleCache.mock.calls[0][0]
    expect(key).toBe('k:items')
    expect(staleKey).toBe('k:items:stale')
  })

  it('keeps shelf pools for CacheTtl.Long (cold theme misses)', async () => {
    await mangaListService.getMangaListItems({} as any)

    expect(asStaleCacheMock(cacheModule).cacheSet).toHaveBeenCalledWith(
      'k:items',
      expect.anything(),
      { ttlSeconds: 3 }
    )
  })
})
