/**
 * Tests for the cached set of mixes behind the detail and save paths of
 * {@link forYouService}. Repositories mocked, no DB.
 *
 * @module domains/user/__tests__/services/for-you-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))
const m = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
  computeMixes: vi.fn(),
  loadTrackCards: vi.fn(),
  createWithTracks: vi.fn(),
  filterPublicTracks: vi.fn(),
}))
vi.mock('@music/repositories/for-you', () => ({
  filterPublicTracks: m.filterPublicTracks,
}))
vi.mock('@lib/cache', () => ({
  cacheGet: m.cacheGet,
  cacheSet: m.cacheSet,
  CacheTtl: { VeryShort: 300 },
}))
vi.mock('@user/services/for-you/compute', () => ({
  computeMixes: m.computeMixes,
}))
vi.mock('@user/services/playlist/helpers', () => ({
  loadTrackCards: m.loadTrackCards,
}))
vi.mock('@user/services/playlist', () => ({
  playlistService: { createWithTracks: m.createWithTracks },
}))

const { forYouService } = await import('@user/services/for-you')

const SET = {
  mixes: [
    { key: 'on-repeat', kind: 'on-repeat', trackIds: [3, 1, 2, 4, 5, 6] },
    {
      key: 'taste:artist:10',
      kind: 'taste',
      seed: { type: 'artist', id: 10, name: 'Aimer' },
      trackIds: [7, 8, 9, 10, 11],
    },
  ],
}

beforeEach(() => {
  vi.clearAllMocks()
  m.cacheGet.mockResolvedValue(null)
  m.computeMixes.mockResolvedValue(SET)
  m.loadTrackCards.mockImplementation(async (ids: number[]) =>
    ids.map((id) => ({ id }))
  )
  m.createWithTracks.mockResolvedValue({ id: 5 })
  m.filterPublicTracks.mockImplementation(async (ids: number[]) => ids)
})

describe('forYouService', () => {
  it('lists summaries with the first 4 tracks as preview', async () => {
    const { mixes } = await forYouService.list('u1')
    expect(mixes[0]).toEqual({
      key: 'on-repeat',
      kind: 'on-repeat',
      trackCount: 6,
      previewTracks: [{ id: 3 }, { id: 1 }, { id: 2 }, { id: 4 }],
    })
    expect(mixes[1]?.seed).toEqual({ type: 'artist', id: 10, name: 'Aimer' })
  })

  it('caches one entry per user and reuses it for the detail', async () => {
    await forYouService.list('u1')
    expect(m.cacheSet).toHaveBeenCalledTimes(1)
    expect(m.cacheSet).toHaveBeenCalledWith(
      expect.stringContaining('u1'),
      SET,
      { ttlSeconds: 300 }
    )
    m.cacheGet.mockResolvedValue(SET)
    const detail = await forYouService.getMix('u1', 'taste:artist:10')
    expect(m.computeMixes).toHaveBeenCalledTimes(1)
    expect(detail.mix).toEqual({
      key: 'taste:artist:10',
      kind: 'taste',
      seed: { type: 'artist', id: 10, name: 'Aimer' },
      trackCount: 5,
    })
    expect(detail.tracks.map((card: { id: number }) => card.id)).toEqual([
      7, 8, 9, 10, 11,
    ])
  })

  it('answers 404 PLAYLIST_NOT_FOUND for an unknown key', async () => {
    await expect(forYouService.getMix('u1', 'nope')).rejects.toMatchObject({
      code: 'PLAYLIST_NOT_FOUND',
    })
    await expect(forYouService.saveMix('u1', 'nope')).rejects.toMatchObject({
      code: 'PLAYLIST_NOT_FOUND',
    })
    expect(m.createWithTracks).not.toHaveBeenCalled()
  })

  it('saves the mix tracks in order under an English default name', async () => {
    await forYouService.saveMix('u1', 'on-repeat')
    expect(m.createWithTracks).toHaveBeenCalledWith(
      'u1',
      'On Repeat',
      [3, 1, 2, 4, 5, 6]
    )
    await forYouService.saveMix('u1', 'taste:artist:10')
    expect(m.createWithTracks).toHaveBeenLastCalledWith(
      'u1',
      'Mix: Aimer',
      [7, 8, 9, 10, 11]
    )
  })

  it('uses the given name when saving', async () => {
    await forYouService.saveMix('u1', 'on-repeat', 'My loop')
    expect(m.createWithTracks).toHaveBeenCalledWith(
      'u1',
      'My loop',
      expect.any(Array)
    )
  })

  it('skips stale ids, keeping order', async () => {
    m.filterPublicTracks.mockResolvedValue([3, 2, 6])
    await forYouService.saveMix('u1', 'on-repeat')
    expect(m.createWithTracks).toHaveBeenCalledWith(
      'u1',
      'On Repeat',
      [3, 2, 6]
    )
  })

  it('answers 404 when no saveable track is left', async () => {
    m.filterPublicTracks.mockResolvedValue([])
    await expect(
      forYouService.saveMix('u1', 'on-repeat')
    ).rejects.toMatchObject({ code: 'PLAYLIST_NOT_FOUND' })
    expect(m.createWithTracks).not.toHaveBeenCalled()
  })
})
