/**
 * Tests for {@link musicListService}.
 *
 * @module domains/music/__tests__/services/music-list-service
 * @remarks
 * Exercises the compute pipeline in isolation: {@link withStaleCache} is mocked to run `compute`,
 * repositories and mappers are mocked. Covers the empty-list short-circuit and the page-wide batch of
 * artists, store links (Spotify first) and first anime grouped by music id. Follows the repo TDD/unit-test layout.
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
vi.mock('@lib/cache/config', () => ({ CacheTtl: { Stale: 1, Medium: 2 } }))
vi.mock('@music/cache/music-list', () => ({
  musicListCache: { key: () => 'k', get: vi.fn(), set: vi.fn() },
}))
vi.mock('@music/mappers/music-filters', () => ({
  mapMusicListFilters: (p: unknown) => p,
}))

const {
  getMusicList,
  getMusicListCount,
  findArtistsByMusicIds,
  findStreamsByMusicIds,
  findFirstAnimeByMusicIds,
  mapCards,
} = vi.hoisted(() => ({
  getMusicList: vi.fn(),
  getMusicListCount: vi.fn(),
  findArtistsByMusicIds: vi.fn(),
  findStreamsByMusicIds: vi.fn(),
  findFirstAnimeByMusicIds: vi.fn(),
  mapCards: vi.fn(),
}))

vi.mock('@music/repositories/music-list', () => ({
  musicListRepository: {
    getMusicList: getMusicList,
    getMusicListCount: getMusicListCount,
  },
}))
vi.mock('@music/repositories/music-relation', () => ({
  musicRelationRepository: { findArtistsByMusicIds },
}))
vi.mock('@music/repositories/music-stream', () => ({
  musicStreamRepository: { findStreamsByMusicIds },
}))
vi.mock('@music/repositories/anime-music', () => ({
  animeMusicRepository: { findFirstAnimeByMusicIds },
}))
vi.mock('@music/mappers/music-card', () => ({
  mapMusicListToCards: mapCards,
}))

import { musicListService } from '@music/services/music-list'

describe('musicListService.getMusicList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('short-circuits to an empty list without querying artists', async () => {
    getMusicList.mockResolvedValue([])
    getMusicListCount.mockResolvedValue(0)

    const { value } = await musicListService.getMusicList({
      page: 1,
      limit: 10,
    })

    expect(value).toEqual({ list: [], total: 0 })
    expect(findArtistsByMusicIds).not.toHaveBeenCalled()
    expect(findStreamsByMusicIds).not.toHaveBeenCalled()
    expect(findFirstAnimeByMusicIds).not.toHaveBeenCalled()
    expect(mapCards).not.toHaveBeenCalled()
  })

  it('batches artists, streams and anime for the page before mapping', async () => {
    getMusicList.mockResolvedValue([{ id: 1 }, { id: 2 }])
    getMusicListCount.mockResolvedValue(2)
    findArtistsByMusicIds.mockResolvedValue([
      { musicId: 1, malId: 5, name: 'A' },
      { musicId: 1, malId: 6, name: 'B' },
      { musicId: 2, malId: 7, name: 'C' },
    ])
    findStreamsByMusicIds.mockResolvedValue([
      { musicId: 1, provider: 'amazon', url: 'az' },
      { musicId: 1, provider: 'spotify', url: 'sp' },
    ])
    findFirstAnimeByMusicIds.mockResolvedValue([
      { musicId: 2, malId: 52991, title: 'Sousou no Frieren' },
    ])
    mapCards.mockReturnValue(['card'])

    const { value } = await musicListService.getMusicList({
      page: 1,
      limit: 10,
    })

    expect(findArtistsByMusicIds).toHaveBeenCalledWith([1, 2])
    expect(findStreamsByMusicIds).toHaveBeenCalledWith([1, 2])
    expect(findFirstAnimeByMusicIds).toHaveBeenCalledWith([1, 2])
    expect(mapCards).toHaveBeenCalledWith({
      musicList: [{ id: 1 }, { id: 2 }],
      artistsByMusicId: {
        1: [
          { malId: 5, name: 'A' },
          { malId: 6, name: 'B' },
        ],
        2: [{ malId: 7, name: 'C' }],
      },
      streamsByMusicId: {
        1: [
          { provider: 'spotify', url: 'sp' },
          { provider: 'amazon', url: 'az' },
        ],
      },
      animeByMusicId: { 2: { malId: 52991, title: 'Sousou no Frieren' } },
    })
    expect(value).toEqual({ list: ['card'], total: 2 })
  })
})
