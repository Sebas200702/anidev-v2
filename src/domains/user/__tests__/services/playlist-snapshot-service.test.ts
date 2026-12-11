/**
 * Tests for {@link playlistService.createWithTracks}: atomic cap-safe creation. Repositories mocked.
 *
 * @module domains/user/__tests__/services/playlist-snapshot-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))
const repo = vi.hoisted(() => ({
  createWithTracks: vi.fn(),
  findOwned: vi.fn(),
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
  repo.createWithTracks.mockResolvedValue({ status: 'created', row })
  repo.findOwned.mockResolvedValue({ ...row, trackCount: 3 })
})

describe('playlistService.createWithTracks', () => {
  it('creates the playlist and tracks in one repository call', async () => {
    const created = await playlistService.createWithTracks(
      'u1',
      'Mix',
      [3, 1, 2]
    )
    expect(repo.createWithTracks).toHaveBeenCalledWith({
      userId: 'u1',
      name: 'Mix',
      musicIds: [3, 1, 2],
      maxPlaylists: 200,
      maxTracks: expect.any(Number),
    })
    expect(created).toMatchObject({
      id: 9,
      visibility: 'private',
      trackCount: 3,
    })
  })

  it('answers 409 at the playlist cap', async () => {
    repo.createWithTracks.mockResolvedValue({ status: 'limit' })
    await expect(
      playlistService.createWithTracks('u1', 'Mix', [1])
    ).rejects.toMatchObject({ code: 'PLAYLIST_LIMIT_EXCEEDED' })
    expect(repo.findOwned).not.toHaveBeenCalled()
  })
})
