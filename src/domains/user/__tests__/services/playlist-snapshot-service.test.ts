/**
 * Tests for {@link playlistService.createWithTracks}: cap-safe creation, ordered
 * appends and rollback. Repositories mocked.
 *
 * @module domains/user/__tests__/services/playlist-snapshot-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))
const repo = vi.hoisted(() => ({
  createWithinCap: vi.fn(),
  findOwned: vi.fn(),
  addTrack: vi.fn(),
  remove: vi.fn(),
}))
vi.mock('@user/repositories/playlist', () => ({ playlistRepository: repo }))
vi.mock('@music/repositories/music', () => ({ musicRepository: {} }))

const { playlistService } = await import('@user/services/playlist')

const date = new Date('2026-01-01T00:00:00.000Z')
const row = {
  id: 9,
  userId: 'u1',
  name: 'Mix',
  description: null,
  visibility: 'private',
  ownerKind: 'user',
  generatorKey: null,
  sourcePlaylistId: null,
  publishedAt: null,
  likeCount: 0,
  createdAt: date,
  updatedAt: date,
}

beforeEach(() => {
  vi.clearAllMocks()
  repo.createWithinCap.mockResolvedValue({ status: 'created', row })
  repo.findOwned.mockResolvedValue({ ...row, trackCount: 3 })
  repo.addTrack.mockResolvedValue({ status: 'added', position: 0 })
})

describe('playlistService.createWithTracks', () => {
  it('creates a private playlist and appends the tracks in order', async () => {
    const created = await playlistService.createWithTracks(
      'u1',
      'Mix',
      [3, 1, 2]
    )
    expect(repo.addTrack.mock.calls.map((call) => call[1])).toEqual([3, 1, 2])
    expect(created).toMatchObject({
      id: 9,
      visibility: 'private',
      trackCount: 3,
    })
  })

  it('answers 409 at the playlist cap without adding tracks', async () => {
    repo.createWithinCap.mockResolvedValue({ status: 'limit' })
    await expect(
      playlistService.createWithTracks('u1', 'Mix', [1])
    ).rejects.toMatchObject({ code: 'PLAYLIST_LIMIT_EXCEEDED' })
    expect(repo.addTrack).not.toHaveBeenCalled()
  })

  it('removes the playlist when a track cannot be added', async () => {
    repo.addTrack.mockRejectedValue(new Error('boom'))
    await expect(
      playlistService.createWithTracks('u1', 'Mix', [1])
    ).rejects.toThrow('boom')
    expect(repo.remove).toHaveBeenCalledWith(9)
  })
})
