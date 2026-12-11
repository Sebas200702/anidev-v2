/**
 * Unit tests for the existence-safe unlike of private playlists and the
 * single-transaction removeTrack.
 *
 * @module domains/user/__tests__/repositories/playlist-unlike-remove
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { chainRecording } from '@shared/__tests__/helpers/drizzle-mock'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const tx = vi.hoisted(() => ({
  select: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  execute: vi.fn(),
}))
const dbMock = vi.hoisted(() => ({
  select: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  transaction: vi.fn(),
}))
vi.mock('@db/client', () => ({ db: dbMock }))

const { playlistRepository } = await import('@user/repositories/playlist')

const queue = (method: ReturnType<typeof vi.fn>, rows: unknown[]) => {
  const { chain, calls } = chainRecording(rows)
  method.mockReturnValueOnce(chain)
  return calls
}

beforeEach(() => {
  vi.resetAllMocks()
  dbMock.transaction.mockImplementation((cb) => cb(tx))
})

describe('unlike on a private playlist', () => {
  it('answers unavailable for a non-owner without a like row', async () => {
    queue(tx.select, [{ visibility: 'private', likeCount: 3, ownerId: 'o1' }])
    queue(tx.delete, [])

    expect(await playlistRepository.unlike(7, 'u1')).toEqual({
      status: 'unavailable',
    })
    expect(tx.update).not.toHaveBeenCalled()
  })

  it('answers unchanged for the owner without a like row', async () => {
    queue(tx.select, [{ visibility: 'private', likeCount: 3, ownerId: 'o1' }])
    queue(tx.delete, [])

    expect(await playlistRepository.unlike(7, 'o1')).toEqual({
      status: 'unchanged',
      likeCount: 3,
    })
  })

  it('still removes the like of a previous liker', async () => {
    queue(tx.select, [{ visibility: 'private', likeCount: 3, ownerId: 'o1' }])
    queue(tx.delete, [{ userId: 'u1' }])
    queue(tx.update, [{ likeCount: 2 }])

    expect(await playlistRepository.unlike(7, 'u1')).toEqual({
      status: 'changed',
      likeCount: 2,
    })
  })

  it('keeps the idempotent answer on a published playlist', async () => {
    queue(tx.select, [{ visibility: 'published', likeCount: 3, ownerId: 'o1' }])
    queue(tx.delete, [])

    expect(await playlistRepository.unlike(7, 'u1')).toEqual({
      status: 'unchanged',
      likeCount: 3,
    })
  })
})

describe('removeTrack', () => {
  it('locks the playlist, deletes and touches it in one transaction', async () => {
    queue(tx.select, [{ id: 7 }])
    queue(tx.delete, [{ musicId: 9 }])
    queue(tx.update, [])

    expect(await playlistRepository.removeTrack(7, 9)).toBe(true)
    expect(dbMock.transaction).toHaveBeenCalledTimes(1)
    expect(dbMock.delete).not.toHaveBeenCalled()
    expect(dbMock.update).not.toHaveBeenCalled()
    expect(tx.update).toHaveBeenCalledTimes(1)
  })

  it('reports false and does not touch the playlist when absent', async () => {
    queue(tx.select, [{ id: 7 }])
    queue(tx.delete, [])

    expect(await playlistRepository.removeTrack(7, 9)).toBe(false)
    expect(tx.update).not.toHaveBeenCalled()
  })
})
