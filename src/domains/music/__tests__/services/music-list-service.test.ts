/**
 * Tests for {@link musicListService}.
 *
 * @module domains/music/__tests__/services/music-list-service
 * @remarks
 * Exercises the compute pipeline in isolation: the cache primitives are mocked to always miss,
 * repositories and mappers are mocked. Covers the empty-list short-circuit and the page-wide batch of
 * artists, store links (Spotify first) and first anime grouped by music id. Follows the repo TDD/unit-test layout.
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

const { mapCards } = vi.hoisted(() => ({ mapCards: vi.fn() }))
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
