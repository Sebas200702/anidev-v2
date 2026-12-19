/**
 * Tests for {@link mangaListService.getMangaListItems} (list-only path).
 *
 * @module domains/manga/__tests__/services/manga-list-items-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { MangaFiltersParams } from '@manga/types'

const { getList, getCount } = await vi.hoisted(async () =>
  (
    await import('@manga/__tests__/helpers/manga-list-mocks')
  ).createMangaListHandles()
)
vi.mock('@manga/mappers/manga-mapper', async () =>
  (await import('@manga/__tests__/helpers/manga-list-mocks')).mangaMapperMock()
)
vi.mock('@lib/cache/cache-primitives', () =>
  import('@/test-utils/cache-store-mock').then((m) =>
    m.missingCachePrimitives()
  )
)
vi.mock('@manga/repositories/manga-list', async () =>
  (await import('@manga/__tests__/helpers/manga-list-mocks')).mangaListRepoMock(
    {
      getList,
      getCount,
    }
  )
)
vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

import { cacheSet } from '@lib/cache/cache-primitives'
import { CacheTtl } from '@lib/cache/config'
import { mangaListService } from '@manga/services/manga-service'

describe('mangaListService.getMangaListItems', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getList.mockResolvedValue([{ malId: 1 }, { malId: 2 }])
    getCount.mockResolvedValue(2)
  })

  it('never runs the count query', async () => {
    await mangaListService.getMangaListItems({} as MangaFiltersParams)

    expect(getList).toHaveBeenCalledWith(
      expect.objectContaining({ parentalVariant: 'safe' })
    )
    expect(getCount).not.toHaveBeenCalled()
  })

  it('returns the same items as the full list path', async () => {
    const full = await mangaListService.getMangaList({} as MangaFiltersParams)
    const items = await mangaListService.getMangaListItems(
      {} as MangaFiltersParams
    )

    expect(items.value).toEqual(full.value.list)
  })

  it('uses its own cache key namespace', async () => {
    await mangaListService.getMangaListItems({} as MangaFiltersParams)

    const keys = vi.mocked(cacheSet).mock.calls.map(([key]) => key)
    expect(keys).toEqual([
      expect.stringMatching(/^manga:list:v5:.*:items$/),
      expect.stringMatching(/^manga:list:v5:.*:items:stale$/),
    ])
  })

  it('keeps shelf pools for CacheTtl.Long (cold theme misses)', async () => {
    await mangaListService.getMangaListItems({} as MangaFiltersParams)

    expect(cacheSet).toHaveBeenCalledWith(
      expect.stringMatching(/:items$/),
      expect.anything(),
      { ttlSeconds: CacheTtl.Long }
    )
  })
})
