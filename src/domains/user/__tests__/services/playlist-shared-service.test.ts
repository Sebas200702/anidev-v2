/**
 * Tests for the shared (public) side of {@link playlistService}: readable
 * visibility matrix, published-only search and likes. Repositories mocked.
 *
 * @module domains/user/__tests__/services/playlist-shared-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))

const repo = vi.hoisted(() => ({
  findSharedById: vi.fn(),
  findOwned: vi.fn(),
  listTracks: vi.fn(),
  findPublished: vi.fn(),
  findPublishedContaining: vi.fn(),
  like: vi.fn(),
  unlike: vi.fn(),
}))
const cards = vi.hoisted(() => ({ loadTrackCards: vi.fn() }))
vi.mock('@user/repositories/playlist', () => ({ playlistRepository: repo }))
vi.mock('@music/repositories/music', () => ({ musicRepository: {} }))
vi.mock('../../services/playlist/helpers', () => ({
  loadTrackCards: cards.loadTrackCards,
}))

const { playlistService } = await import('@user/services/playlist')
const { PUBLISHED_PAGE_SIZE } = await import('@user/constants')

const date = new Date('2026-01-01T00:00:00.000Z')
const row = (visibility: string) => ({
  id: 7,
  userId: 'owner',
  name: 'Openings',
  description: null,
  visibility,
  ownerKind: 'user',
  generatorKey: null,
  sourcePlaylistId: null,
  publishedAt: null,
  likeCount: 3,
  createdAt: date,
  updatedAt: date,
  trackCount: 1,
})
const codeOf = async (promise: Promise<unknown>) =>
  promise.then(
    () => undefined,
    (error: { code?: string }) => error.code
  )

beforeEach(() => {
  vi.resetAllMocks()
  repo.listTracks.mockResolvedValue([{ musicId: 9, position: 0 }])
  cards.loadTrackCards.mockResolvedValue([{ id: 9 }])
})

describe('getReadable', () => {
  it.each(['published', 'unlisted'])(
    'lets an anonymous viewer read a %s playlist with ordered tracks',
    async (visibility) => {
      repo.findSharedById.mockResolvedValue(row(visibility))

      const detail = await playlistService.getReadable(undefined, 7)

      expect(detail).toMatchObject({ id: 7, tracks: [{ id: 9 }] })
      expect(detail).not.toHaveProperty('userId')
      expect(repo.findOwned).not.toHaveBeenCalled()
    }
  )

  it('hides a private playlist from anonymous and other viewers with 404', async () => {
    repo.findSharedById.mockResolvedValue(undefined)
    repo.findOwned.mockResolvedValue(undefined)

    expect(await codeOf(playlistService.getReadable(undefined, 7))).toBe(
      'PLAYLIST_NOT_FOUND'
    )
    expect(await codeOf(playlistService.getReadable('other', 7))).toBe(
      'PLAYLIST_NOT_FOUND'
    )
    expect(repo.findOwned).toHaveBeenCalledTimes(1)
    expect(repo.findOwned).toHaveBeenCalledWith('other', 7)
  })

  it('lets the owner read their private playlist', async () => {
    repo.findSharedById.mockResolvedValue(undefined)
    repo.findOwned.mockResolvedValue(row('private'))

    expect(await playlistService.getReadable('owner', 7)).toMatchObject({
      visibility: 'private',
    })
  })
})

describe('searchPublished', () => {
  it('lists published playlists by likes, paged, with the name fragment', async () => {
    repo.findPublished.mockResolvedValue([row('published')])

    const result = await playlistService.searchPublished({ q: 'op', page: 3 })

    expect(repo.findPublished).toHaveBeenCalledWith({
      query: 'op',
      sort: 'likes',
      limit: PUBLISHED_PAGE_SIZE,
      offset: 2 * PUBLISHED_PAGE_SIZE,
    })
    expect(result.items).toHaveLength(1)
    expect(result).toMatchObject({ page: 3, pageSize: PUBLISHED_PAGE_SIZE })
  })
})

describe('like and unlike', () => {
  it('returns the new state and counter', async () => {
    repo.like.mockResolvedValue({ status: 'changed', likeCount: 4 })
    repo.unlike.mockResolvedValue({ status: 'unchanged', likeCount: 3 })

    expect(await playlistService.like('u1', 7)).toEqual({
      playlistId: 7,
      liked: true,
      likeCount: 4,
    })
    expect(await playlistService.unlike('u1', 7)).toEqual({
      playlistId: 7,
      liked: false,
      likeCount: 3,
    })
    expect(repo.like).toHaveBeenCalledWith(7, 'u1')
  })

  it('answers 404 when the playlist is private or missing', async () => {
    repo.like.mockResolvedValue({ status: 'unavailable' })
    repo.unlike.mockResolvedValue({ status: 'unavailable' })

    expect(await codeOf(playlistService.like('u1', 7))).toBe(
      'PLAYLIST_NOT_FOUND'
    )
    expect(await codeOf(playlistService.unlike('u1', 7))).toBe(
      'PLAYLIST_NOT_FOUND'
    )
  })
})

describe('playlistService.listPublishedContaining', () => {
  it('lists the published playlists that hold the song, mapped for display', async () => {
    repo.findPublishedContaining.mockResolvedValue([row('published')])
    const result = await playlistService.listPublishedContaining(42)
    expect(repo.findPublishedContaining).toHaveBeenCalledWith(
      42,
      expect.any(Number)
    )
    expect(result).toEqual([
      { id: 7, name: 'Openings', ownerKind: 'user', trackCount: 1 },
    ])
  })

  it('returns an empty list when no playlist holds it', async () => {
    repo.findPublishedContaining.mockResolvedValue([])
    expect(await playlistService.listPublishedContaining(42)).toEqual([])
  })
})
