/**
 * Unit tests for the atomic playlist writes: create under the per-user cap,
 * reorder validated in the same transaction, and the per-user lock taken
 * before the duplicate cap check. `db` is stubbed.
 *
 * @module domains/user/__tests__/repositories/playlist-atomic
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
  execute: vi.fn(),
}))
const dbMock = vi.hoisted(() => ({ transaction: vi.fn() }))
vi.mock('@db/client', () => ({ db: dbMock }))

const { playlistRepository } = await import('@user/repositories/playlist')

const queue = (method: ReturnType<typeof vi.fn>, ...batches: unknown[][]) =>
  batches.map((rows) => {
    const { chain, calls } = chainRecording(rows)
    method.mockReturnValueOnce(chain)
    return calls
  })

beforeEach(() => {
  vi.resetAllMocks()
  dbMock.transaction.mockImplementation((cb) => cb(tx))
  tx.execute.mockResolvedValue(undefined)
})

describe('createWithinCap', () => {
  it('locks the user, counts and inserts in one transaction', async () => {
    queue(tx.select, [{ total: 3 }])
    queue(tx.insert, [{ id: 7, name: 'A' }])

    expect(await playlistRepository.createWithinCap('u1', 'A', 200)).toEqual({
      status: 'created',
      row: { id: 7, name: 'A' },
    })
    expect(tx.execute).toHaveBeenCalledTimes(1)
    expect(dbMock.transaction).toHaveBeenCalledTimes(1)
  })

  it('reports the cap without inserting', async () => {
    queue(tx.select, [{ total: 200 }])

    expect(await playlistRepository.createWithinCap('u1', 'A', 200)).toEqual({
      status: 'limit',
    })
    expect(tx.insert).not.toHaveBeenCalled()
  })
})

describe('reorder', () => {
  it('rejects a non-permutation read under the lock and writes nothing', async () => {
    queue(tx.select, [{ id: 7 }], [{ musicId: 1 }, { musicId: 2 }])

    expect(await playlistRepository.reorder(7, [1, 3])).toBe('invalid')
    expect(tx.execute).not.toHaveBeenCalled()
    expect(tx.update).not.toHaveBeenCalled()
  })

  it('applies a permutation of the locked track set', async () => {
    queue(tx.select, [{ id: 7 }], [{ musicId: 1 }, { musicId: 2 }])
    queue(tx.update, [])

    expect(await playlistRepository.reorder(7, [2, 1])).toBe('ok')
    expect(tx.execute).toHaveBeenCalledTimes(1)
  })
})

describe('duplicate', () => {
  it('takes the per-user lock before counting the cap', async () => {
    queue(tx.select, [{ name: 'S', description: null }], [{ total: 200 }])

    expect(
      await playlistRepository.duplicate({
        sourceId: 3,
        userId: 'u1',
        maxPlaylists: 200,
        maxTracks: 1000,
      })
    ).toEqual({ status: 'limit' })
    expect(tx.execute).toHaveBeenCalledTimes(1)
  })
})
