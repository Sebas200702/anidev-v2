/**
 * Unit tests for {@link musicLikeRepository}: reads, idempotent writes and
 * error wrapping. The database client is mocked.
 *
 * @module domains/music/__tests__/repositories/music-like-repository
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'
import {
  chainRecording,
  throwOnQuery,
} from '@shared/__tests__/helpers/drizzle-mock'

const { select, insert, remove } = vi.hoisted(() => ({
  select: vi.fn(),
  insert: vi.fn(),
  remove: vi.fn(),
}))
vi.mock('@db/client', () => ({ db: { select, insert, delete: remove } }))
vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { musicLikeRepository } = await import('@music/repositories/music-like')

beforeEach(() => vi.clearAllMocks())

describe('musicLikeRepository', () => {
  it('counts the likes of a song', async () => {
    select.mockReturnValue(chainRecording([{ total: 4 }]).chain)
    expect(await musicLikeRepository.countLikes(7)).toBe(4)
  })

  it('counts zero when there is no row', async () => {
    select.mockReturnValue(chainRecording([]).chain)
    expect(await musicLikeRepository.countLikes(7)).toBe(0)
  })

  it('tells whether the user likes the song', async () => {
    select.mockReturnValue(chainRecording([{ userId: 'u1' }]).chain)
    expect(await musicLikeRepository.hasLiked(7, 'u1')).toBe(true)
    select.mockReturnValue(chainRecording([]).chain)
    expect(await musicLikeRepository.hasLiked(7, 'u1')).toBe(false)
  })

  it('inserts a like ignoring a repeated one', async () => {
    const onConflictDoNothing = vi.fn().mockResolvedValue(undefined)
    const values = vi.fn().mockReturnValue({ onConflictDoNothing })
    insert.mockReturnValue({ values })
    await musicLikeRepository.addLike(7, 'u1')
    expect(values).toHaveBeenCalledWith({ musicId: 7, userId: 'u1' })
    expect(onConflictDoNothing).toHaveBeenCalled()
  })

  it('wraps database failures in an InfraError', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(musicLikeRepository.countLikes(7)).rejects.toBeInstanceOf(
      InfraError
    )
    insert.mockImplementation(throwOnQuery)
    await expect(musicLikeRepository.addLike(7, 'u1')).rejects.toBeInstanceOf(
      InfraError
    )
    remove.mockImplementation(throwOnQuery)
    await expect(
      musicLikeRepository.removeLike(7, 'u1')
    ).rejects.toBeInstanceOf(InfraError)
  })
})
