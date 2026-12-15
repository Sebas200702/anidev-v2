/**
 * The artist's song links for fixed lists: no count, no card enrichment.
 *
 * @module domains/music/__tests__/services/artist-song-links
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', REDIS_URL: 'redis://localhost:6379' },
}))

const m = vi.hoisted(() => ({
  getMusicList: vi.fn(),
  getMusicRows: vi.fn(),
}))

vi.mock('@music/cache/artist-detail', () => ({
  artistDetailCacheKey: (view: string, args: unknown) =>
    `${view}:${JSON.stringify(args)}`,
  withArtistDetailCache: async (
    _key: string,
    _ttl: number,
    compute: () => Promise<unknown>
  ) => ({ value: await compute(), isStale: false }),
}))
vi.mock('@music/repositories/artist-detail', () => ({
  artistDetailRepository: {},
}))
vi.mock('@music/repositories/artist-anime', () => ({
  artistAnimeRepository: {},
}))
vi.mock('@anime/services/anime-backdrop', () => ({ animeBackdropService: {} }))
vi.mock('@anime/services/anime-related', () => ({ animeRelatedService: {} }))
vi.mock('@music/services/music-list', () => ({
  musicListService: { getMusicList: m.getMusicList },
}))
vi.mock('@music/repositories/music-list', () => ({
  musicListRepository: { getMusicList: m.getMusicRows },
}))

const { artistDetailService } = await import('@music/services/artist-detail')

describe('artistDetailService.getSongLinks', () => {
  it('reads only ids and titles: no count and no card enrichment', async () => {
    m.getMusicRows.mockResolvedValue([
      { id: 9, title: 'Idol', type: 'OP' },
      { id: 4, title: null, type: 'ED' },
    ])
    const { value } = await artistDetailService.getSongLinks(3, 9)
    expect(value).toEqual([
      { id: 9, title: 'Idol' },
      { id: 4, title: '' },
    ])
    expect(m.getMusicRows).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 1,
        limit: 9,
        sort: 'popularity',
        artistIds: [3],
      })
    )
    expect(m.getMusicList).not.toHaveBeenCalled()
  })
})
