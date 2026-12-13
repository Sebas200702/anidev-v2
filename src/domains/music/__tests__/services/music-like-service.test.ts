/**
 * Tests for {@link musicLikeService}: existence check, idempotent like and
 * unlike, and the count returned to the caller. Repositories mocked.
 *
 * @module domains/music/__tests__/services/music-like-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MusicNotFoundError } from '@music/errors'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))
const mocks = vi.hoisted(() => ({
  getMusicById: vi.fn(),
  addLike: vi.fn(),
  removeLike: vi.fn(),
  countLikes: vi.fn(),
  hasLiked: vi.fn(),
}))
vi.mock('@music/repositories/music', () => ({
  musicRepository: { getMusicById: mocks.getMusicById },
}))
vi.mock('@music/repositories/music-like', () => ({
  musicLikeRepository: {
    addLike: mocks.addLike,
    removeLike: mocks.removeLike,
    countLikes: mocks.countLikes,
    hasLiked: mocks.hasLiked,
  },
}))

const { musicLikeService } = await import('@music/services/music-like')

beforeEach(() => {
  vi.clearAllMocks()
  mocks.getMusicById.mockResolvedValue({ id: 5 })
  mocks.countLikes.mockResolvedValue(3)
})

describe('musicLikeService.like', () => {
  it('stores the like and returns the new count', async () => {
    const result = await musicLikeService.like('u1', 5)
    expect(mocks.addLike).toHaveBeenCalledWith(5, 'u1')
    expect(result).toEqual({ musicId: 5, liked: true, likeCount: 3 })
  })

  it('throws MusicNotFoundError for a missing track and stores nothing', async () => {
    mocks.getMusicById.mockResolvedValue(undefined)
    await expect(musicLikeService.like('u1', 5)).rejects.toBeInstanceOf(
      MusicNotFoundError
    )
    expect(mocks.addLike).not.toHaveBeenCalled()
  })
})

describe('musicLikeService.unlike', () => {
  it('removes the like and returns the new count', async () => {
    mocks.countLikes.mockResolvedValue(2)
    const result = await musicLikeService.unlike('u1', 5)
    expect(mocks.removeLike).toHaveBeenCalledWith(5, 'u1')
    expect(result).toEqual({ musicId: 5, liked: false, likeCount: 2 })
  })

  it('throws MusicNotFoundError for a missing track', async () => {
    mocks.getMusicById.mockResolvedValue(undefined)
    await expect(musicLikeService.unlike('u1', 5)).rejects.toBeInstanceOf(
      MusicNotFoundError
    )
  })
})

describe('musicLikeService.getState', () => {
  it('reports the count and whether the viewer liked it', async () => {
    mocks.hasLiked.mockResolvedValue(true)
    expect(await musicLikeService.getState(5, 'u1')).toEqual({
      likeCount: 3,
      isLiked: true,
    })
  })

  it('never reads the viewer like for an anonymous visitor', async () => {
    expect(await musicLikeService.getState(5, null)).toEqual({
      likeCount: 3,
      isLiked: false,
    })
    expect(mocks.hasLiked).not.toHaveBeenCalled()
  })
})
