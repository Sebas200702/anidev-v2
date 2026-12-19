/**
 * Tests for {@link playlistService}: owner-only access, caps, duplicates and
 * reorder permutation rules. Repositories are mocked; assertions cover both the
 * thrown error and the repository calls that must (not) happen.
 *
 * @module domains/user/__tests__/services/playlist-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))

const repo = vi.hoisted(() => ({
  listByUser: vi.fn(),
  createWithinCap: vi.fn(),
  findOwned: vi.fn(),
  create: vi.fn(),
  remove: vi.fn(),
  listTracks: vi.fn(),
  addTrack: vi.fn(),
  removeTrack: vi.fn(),
  reorder: vi.fn(),
  update: vi.fn(),
  duplicate: vi.fn(),
}))
const music = vi.hoisted(() => ({ findManyByIds: vi.fn() }))
const cards = vi.hoisted(() => ({ loadTrackCards: vi.fn() }))
vi.mock('@user/repositories/playlist', () => ({ playlistRepository: repo }))
vi.mock('@music/repositories/music', () => ({ musicRepository: music }))
vi.mock('@user/services/playlist/helpers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@user/services/playlist/helpers')>()),
  loadTrackCards: cards.loadTrackCards,
}))

const { playlistService } = await import('@user/services/playlist')
const { MAX_PLAYLISTS_PER_USER, MAX_TRACKS_PER_PLAYLIST } = await import(
  '@user/constants'
)

const date = new Date('2026-01-01T00:00:00.000Z')
const owned = {
  id: 7,
  userId: 'u1',
  name: 'Openings',
  description: null,
  visibility: 'private',
  ownerKind: 'user',
  generatorKey: null,
  sourcePlaylistId: null,
  publishedAt: null,
  likeCount: 0,
  createdAt: date,
  updatedAt: date,
  trackCount: 2,
}
const codeOf = async (promise: Promise<unknown>) =>
  promise.then(
    () => undefined,
    (error: { code?: string }) => error.code
  )

beforeEach(() => {
  vi.resetAllMocks()
  repo.findOwned.mockResolvedValue(owned)
})

describe('owner-only access', () => {
  it('answers PLAYLIST_NOT_FOUND and never writes for a foreign playlist', async () => {
    repo.findOwned.mockResolvedValue(undefined)

    for (const call of [
      playlistService.getDetail('u2', 7),
      playlistService.update('u2', 7, { name: 'x' }),
      playlistService.remove('u2', 7),
      playlistService.addTrack('u2', 7, 1),
      playlistService.removeTrack('u2', 7, 1),
      playlistService.reorder('u2', 7, [1]),
    ])
      expect(await codeOf(call)).toBe('PLAYLIST_NOT_FOUND')

    expect(repo.findOwned).toHaveBeenCalledWith('u2', 7)
    expect(repo.update).not.toHaveBeenCalled()
    expect(repo.remove).not.toHaveBeenCalled()
    expect(repo.addTrack).not.toHaveBeenCalled()
    expect(repo.removeTrack).not.toHaveBeenCalled()
    expect(repo.reorder).not.toHaveBeenCalled()
  })
})

describe('create', () => {
  it('creates a playlist with zero tracks and ISO dates', async () => {
    repo.createWithinCap.mockResolvedValue({
      status: 'created',
      row: { ...owned, trackCount: undefined },
    })

    const created = await playlistService.create('u1', 'Openings')

    expect(repo.createWithinCap).toHaveBeenCalledWith(
      'u1',
      'Openings',
      MAX_PLAYLISTS_PER_USER
    )
    expect(created).toEqual({
      id: 7,
      name: 'Openings',
      description: null,
      visibility: 'private',
      ownerKind: 'user',
      sourcePlaylistId: null,
      likeCount: 0,
      publishedAt: null,
      trackCount: 0,
      createdAt: date.toISOString(),
      updatedAt: date.toISOString(),
    })
  })

  it('creates with the visibility the user chose', async () => {
    repo.createWithinCap.mockResolvedValue({
      status: 'created',
      row: { ...owned, visibility: 'unlisted', trackCount: undefined },
    })

    const created = await playlistService.create('u1', 'Openings', 'unlisted')

    expect(repo.createWithinCap).toHaveBeenCalledWith(
      'u1',
      'Openings',
      MAX_PLAYLISTS_PER_USER,
      'unlisted'
    )
    expect(created.visibility).toBe('unlisted')
  })

  it('maps the atomic cap result to 409 PLAYLIST_LIMIT_EXCEEDED', async () => {
    repo.createWithinCap.mockResolvedValue({ status: 'limit' })

    expect(await codeOf(playlistService.create('u1', 'x'))).toBe(
      'PLAYLIST_LIMIT_EXCEEDED'
    )
  })
})

describe('getDetail', () => {
  it('returns the summary plus the cards of the tracks in stored order', async () => {
    repo.listTracks.mockResolvedValue([
      { musicId: 9, position: 0 },
      { musicId: 4, position: 1 },
    ])
    cards.loadTrackCards.mockResolvedValue([{ id: 9 }, { id: 4 }])

    const detail = await playlistService.getDetail('u1', 7)

    expect(cards.loadTrackCards).toHaveBeenCalledWith([9, 4])
    expect(detail).toMatchObject({
      id: 7,
      trackCount: 2,
      tracks: [{ id: 9 }, { id: 4 }],
    })
    expect(detail).not.toHaveProperty('userId')
  })
})

describe('addTrack', () => {
  beforeEach(() => music.findManyByIds.mockResolvedValue([{ id: 5 }]))

  it('appends and reports the position', async () => {
    repo.addTrack.mockResolvedValue({ status: 'added', position: 3 })

    expect(await playlistService.addTrack('u1', 7, 5)).toEqual({
      playlistId: 7,
      musicId: 5,
      position: 3,
    })
    expect(repo.addTrack).toHaveBeenCalledWith(7, 5, MAX_TRACKS_PER_PLAYLIST)
  })

  it('maps a missing music row to MUSIC_NOT_FOUND without touching the playlist', async () => {
    music.findManyByIds.mockResolvedValue([])

    expect(await codeOf(playlistService.addTrack('u1', 7, 5))).toBe(
      'MUSIC_NOT_FOUND'
    )
    expect(repo.addTrack).not.toHaveBeenCalled()
  })

  it('maps duplicate and full results to their 409 codes', async () => {
    repo.addTrack.mockResolvedValueOnce({ status: 'duplicate' })
    repo.addTrack.mockResolvedValueOnce({ status: 'full' })

    expect(await codeOf(playlistService.addTrack('u1', 7, 5))).toBe(
      'PLAYLIST_TRACK_DUPLICATE'
    )
    expect(await codeOf(playlistService.addTrack('u1', 7, 5))).toBe(
      'PLAYLIST_LIMIT_EXCEEDED'
    )
  })
})

describe('removeTrack', () => {
  it('removes a present track and 404s an absent one', async () => {
    repo.removeTrack.mockResolvedValueOnce(true).mockResolvedValueOnce(false)

    await expect(
      playlistService.removeTrack('u1', 7, 5)
    ).resolves.toBeUndefined()
    expect(await codeOf(playlistService.removeTrack('u1', 7, 5))).toBe(
      'PLAYLIST_TRACK_NOT_FOUND'
    )
  })
})

describe('reorder', () => {
  it('applies the permutation validated inside the repository transaction', async () => {
    repo.reorder.mockResolvedValue('ok')

    const result = await playlistService.reorder('u1', 7, [3, 1, 2])

    expect(repo.reorder).toHaveBeenCalledWith(7, [3, 1, 2])
    expect(repo.listTracks).not.toHaveBeenCalled()
    expect(result).toEqual({ playlistId: 7, musicIds: [3, 1, 2] })
  })

  it('maps an invalid permutation to PLAYLIST_REORDER_INVALID', async () => {
    repo.reorder.mockResolvedValue('invalid')

    expect(await codeOf(playlistService.reorder('u1', 7, [1]))).toBe(
      'PLAYLIST_REORDER_INVALID'
    )
  })
})

describe('update', () => {
  it('patches then returns the refreshed summary with visibility fields', async () => {
    const publishedAt = new Date('2026-02-01T00:00:00.000Z')
    repo.findOwned.mockResolvedValueOnce(owned).mockResolvedValueOnce({
      ...owned,
      name: 'New',
      visibility: 'published',
      publishedAt,
    })

    const updated = await playlistService.update('u1', 7, {
      name: 'New',
      visibility: 'published',
    })

    expect(repo.update).toHaveBeenCalledWith(7, {
      name: 'New',
      visibility: 'published',
    })
    expect(updated).toMatchObject({
      name: 'New',
      visibility: 'published',
      publishedAt: publishedAt.toISOString(),
    })
  })
})

describe('duplicate', () => {
  it('copies into the caller and returns the new private playlist', async () => {
    repo.duplicate.mockResolvedValue({ status: 'created', id: 8 })
    repo.findOwned.mockResolvedValue({ ...owned, id: 8, sourcePlaylistId: 3 })

    const copy = await playlistService.duplicate('u1', 3, 'Mine')

    expect(repo.duplicate).toHaveBeenCalledWith({
      sourceId: 3,
      userId: 'u1',
      name: 'Mine',
      maxPlaylists: MAX_PLAYLISTS_PER_USER,
      maxTracks: MAX_TRACKS_PER_PLAYLIST,
    })
    expect(repo.findOwned).toHaveBeenCalledWith('u1', 8)
    expect(copy).toMatchObject({
      id: 8,
      visibility: 'private',
      sourcePlaylistId: 3,
    })
  })

  it('maps unavailable sources to 404 and the cap to 409', async () => {
    repo.duplicate.mockResolvedValueOnce({ status: 'unavailable' })
    repo.duplicate.mockResolvedValueOnce({ status: 'limit' })

    expect(await codeOf(playlistService.duplicate('u1', 3))).toBe(
      'PLAYLIST_NOT_FOUND'
    )
    expect(await codeOf(playlistService.duplicate('u1', 3))).toBe(
      'PLAYLIST_LIMIT_EXCEEDED'
    )
  })
})
