/**
 * "Keep it: On all my devices": the queue travels through the account.
 *
 * @module domains/player/__tests__/services/account-queue
 */
import { QUEUE_SNAPSHOT_VERSION } from '@player/constants'
import { resetAuthState } from '@player/engines/episode/progress/auth-state'
import {
  fetchAccountQueue,
  flushAccountQueue,
  scheduleAccountQueueSave,
} from '@player/services/persistence/account-queue'
import { createSnapshot } from '@player/services/persistence/snapshot'
import { createQueueState } from '@player/services/queue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const snapshot = createSnapshot(createQueueState(), 5)
type Fetcher = (url: string, init: RequestInit) => Promise<Response>
const reply = (status: number, body: unknown = {}) =>
  ({ ok: status < 300, status, json: async () => body }) as Response

beforeEach(() => {
  vi.useFakeTimers()
  resetAuthState()
})
afterEach(() => {
  flushAccountQueue(vi.fn<Fetcher>())
  vi.useRealTimers()
})

describe('fetchAccountQueue', () => {
  it('restores the saved snapshot', async () => {
    const fetcher = vi.fn<Fetcher>(async () =>
      reply(200, { data: { snapshot, updatedAt: 'x' } })
    )
    await expect(fetchAccountQueue(fetcher)).resolves.toEqual(snapshot)
    expect(fetcher).toHaveBeenCalledWith(
      '/api/user/queue',
      expect.objectContaining({ credentials: 'same-origin' })
    )
  })

  it('has nothing for a visitor, an empty account or a broken answer', async () => {
    expect(await fetchAccountQueue(async () => reply(401))).toBeUndefined()
    expect(
      await fetchAccountQueue(async () =>
        reply(200, { data: { snapshot: null } })
      )
    ).toBeUndefined()
    expect(
      await fetchAccountQueue(async () =>
        reply(200, { data: { snapshot: { version: QUEUE_SNAPSHOT_VERSION } } })
      )
    ).toBeUndefined()
    expect(
      await fetchAccountQueue(async () => {
        throw new Error('offline')
      })
    ).toBeUndefined()
  })
})

describe('scheduleAccountQueueSave', () => {
  it('sends only the last snapshot, after the queue settles', async () => {
    const fetcher = vi.fn<Fetcher>(async () => reply(200))
    scheduleAccountQueueSave(snapshot, fetcher)
    scheduleAccountQueueSave({ ...snapshot, position: 9 }, fetcher)
    expect(fetcher).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(2500)
    expect(fetcher).toHaveBeenCalledTimes(1)
    const init = fetcher.mock.calls[0]?.[1] as RequestInit
    expect(init.method).toBe('PUT')
    expect(JSON.parse(String(init.body)).snapshot.position).toBe(9)
  })

  it('sends at once when the page is closing', () => {
    const fetcher = vi.fn<Fetcher>(async () => reply(200))
    scheduleAccountQueueSave(snapshot, fetcher)
    flushAccountQueue(fetcher)
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(fetcher.mock.calls[0]?.[1]).toMatchObject({ keepalive: true })
  })

  it('stops calling the account once it answers 401', async () => {
    const fetcher = vi.fn<Fetcher>(async () => reply(401))
    scheduleAccountQueueSave(snapshot, fetcher)
    await vi.advanceTimersByTimeAsync(2500)
    scheduleAccountQueueSave(snapshot, fetcher)
    await vi.advanceTimersByTimeAsync(2500)
    expect(fetcher).toHaveBeenCalledTimes(1)
  })
})
