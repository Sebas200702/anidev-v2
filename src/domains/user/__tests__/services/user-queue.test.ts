/**
 * The queue of an account.
 *
 * @module domains/user/__tests__/services/user-queue
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const repo = vi.hoisted(() => ({ find: vi.fn(), upsert: vi.fn() }))
vi.mock('@user/repositories/user-queue', () => ({ userQueueRepository: repo }))

import { userQueueService } from '@user/services/user-queue'

beforeEach(() => vi.clearAllMocks())

describe('userQueueService', () => {
  it('reads the queue of the user it is given', async () => {
    repo.find.mockResolvedValue({
      snapshot: { version: 1 },
      updatedAt: new Date('2026-01-01T00:00:00Z'),
    })
    await expect(userQueueService.get('u1')).resolves.toEqual({
      snapshot: { version: 1 },
      updatedAt: '2026-01-01T00:00:00.000Z',
    })
    expect(repo.find).toHaveBeenCalledWith('u1')
  })

  it('answers nothing for an account that never saved', async () => {
    repo.find.mockResolvedValue(undefined)
    await expect(userQueueService.get('u1')).resolves.toEqual({
      snapshot: null,
      updatedAt: null,
    })
  })

  it('replaces the queue of that user', async () => {
    repo.upsert.mockResolvedValue(new Date('2026-01-02T00:00:00Z'))
    await expect(userQueueService.put('u1', { version: 1 })).resolves.toEqual({
      updatedAt: '2026-01-02T00:00:00.000Z',
    })
    expect(repo.upsert).toHaveBeenCalledWith('u1', { version: 1 })
  })
})
