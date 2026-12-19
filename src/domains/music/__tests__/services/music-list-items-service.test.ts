/**
 * Tests for {@link musicListService.getMusicListItems} (list-only path).
 *
 * @module domains/music/__tests__/services/music-list-items-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { musicRepos } from '@music/__tests__/helpers/music-list-service-env'

await vi.hoisted(
  () => import('@music/__tests__/helpers/music-list-service-env')
)
const {
  getMusicList,
  getMusicListCount,
  findArtistsByMusicIds,
  findStreamsByMusicIds,
  findFirstAnimeByMusicIds,
} = musicRepos
vi.mock('@music/mappers/music-card', () => ({
  mapMusicListToCards: ({ musicList }: { musicList: unknown[] }) =>
    musicList.map((m) => ({ card: m })),
}))

import { cacheSet } from '@lib/cache/cache-primitives'
import { CacheTtl } from '@lib/cache/config'
import { musicListService } from '@music/services/music-list'

describe('musicListService.getMusicListItems', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    findArtistsByMusicIds.mockResolvedValue([])
    findStreamsByMusicIds.mockResolvedValue([])
    findFirstAnimeByMusicIds.mockResolvedValue([])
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

    const keys = vi.mocked(cacheSet).mock.calls.map(([key]) => key)
    expect(keys).toEqual([
      expect.stringMatching(/^music:list:v\d+:.*:items$/),
      expect.stringMatching(/^music:list:v\d+:.*:items:stale$/),
    ])
  })

  it('keeps shelf pools for CacheTtl.Long (cold theme misses)', async () => {
    await musicListService.getMusicListItems({ page: 1, limit: 10 })

    expect(cacheSet).toHaveBeenCalledWith(
      expect.stringMatching(/:items$/),
      expect.anything(),
      { ttlSeconds: CacheTtl.Long }
    )
  })
})
