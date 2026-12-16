/**
 * Tests for {@link musicListService.getMusicListItems} (list-only path).
 *
 * @module domains/music/__tests__/services/music-list-items-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    APP_BASE_URL: 'http://localhost',
  },
}))
vi.mock('@lib/cache', () =>
  import('@shared/__tests__/helpers/cache-mock').then((m) =>
    m.staleCacheModule()
  )
)
vi.mock('@lib/cache/config', () => ({
  CacheTtl: { Stale: 1, Medium: 2, Long: 3 },
}))
vi.mock('@music/cache/music-list', () => ({
  musicListCache: { key: () => 'k', get: vi.fn(), set: vi.fn() },
}))
vi.mock('@music/mappers/music-filters', () => ({
  mapMusicListFilters: (p: unknown) => p,
}))

const { getMusicList, getMusicListCount } = vi.hoisted(() => ({
  getMusicList: vi.fn(),
  getMusicListCount: vi.fn(),
}))
vi.mock('@music/repositories/music-list', () => ({
  musicListRepository: { getMusicList, getMusicListCount },
}))
vi.mock('@music/repositories/music-relation', () => ({
  musicRelationRepository: { findArtistsByMusicIds: vi.fn(async () => []) },
}))
vi.mock('@music/repositories/music-stream', () => ({
  musicStreamRepository: { findStreamsByMusicIds: vi.fn(async () => []) },
}))
vi.mock('@music/repositories/anime-music', () => ({
  animeMusicRepository: { findFirstAnimeByMusicIds: vi.fn(async () => []) },
}))
vi.mock('@music/mappers/music-card', () => ({
  mapMusicListToCards: ({ musicList }: { musicList: unknown[] }) =>
    musicList.map((m) => ({ card: m })),
}))

import * as cacheModule from '@lib/cache'
import { asStaleCacheMock } from '@shared/__tests__/helpers/cache-mock'
import { musicListService } from '@music/services/music-list'

describe('musicListService.getMusicListItems', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getMusicList.mockResolvedValue([{ id: 1 }, { id: 2 }])
    getMusicListCount.mockResolvedValue(2)
  })

  it('never runs the count query', async () => {
    await musicListService.getMusicListItems({ page: 1, limit: 10 })

    expect(getMusicList).toHaveBeenCalledTimes(1)
    expect(getMusicListCount).not.toHaveBeenCalled()
  })

  it('returns the same items as the full list path', async () => {
    const full = await musicListService.getMusicList({ page: 1, limit: 10 })
    const items = await musicListService.getMusicListItems({
      page: 1,
      limit: 10,
    })

    expect(items.value).toEqual(full.value.list)
  })

  it('returns an empty list for an empty page', async () => {
    getMusicList.mockResolvedValue([])

    const items = await musicListService.getMusicListItems({
      page: 1,
      limit: 10,
    })

    expect(items.value).toEqual([])
  })

  it('uses its own cache key namespace', async () => {
    await musicListService.getMusicListItems({ page: 1, limit: 10 })

    const { key, staleKey } =
      asStaleCacheMock(cacheModule).withStaleCache.mock.calls[0][0]
    expect(key).toBe('k:items')
    expect(staleKey).toBe('k:items:stale')
  })

  it('keeps shelf pools for CacheTtl.Long (cold theme misses)', async () => {
    await musicListService.getMusicListItems({ page: 1, limit: 10 })

    expect(asStaleCacheMock(cacheModule).cacheSet).toHaveBeenCalledWith(
      'k:items',
      expect.anything(),
      { ttlSeconds: 3 }
    )
  })
})
