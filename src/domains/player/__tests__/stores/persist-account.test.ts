/**
 * "Keep it: On all my devices" wired to the player store.
 *
 * @module domains/player/__tests__/stores/persist-account
 */
import { DEFAULT_PREFS } from '@player/constants'
import { createSnapshot } from '@player/services/persistence/snapshot'
import { startPlayerPersistence } from '@player/stores/use-player-store/persist'
import { createPlayerStore } from '@player/stores/use-player-store/store'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { queueOf } from '@player/__tests__/helpers/queue'

const account = vi.hoisted(() => ({
  fetchAccountQueue: vi.fn(),
  scheduleAccountQueueSave: vi.fn(),
  flushAccountQueue: vi.fn(),
}))
vi.mock('@player/services/persistence/account-queue', () => account)

const storage = () => {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  }
}
const withKeep = (keep: 'device' | 'account') => ({
  ...DEFAULT_PREFS,
  queue: { ...DEFAULT_PREFS.queue, keep },
})

beforeEach(() => {
  vi.stubGlobal('localStorage', storage())
  vi.stubGlobal('sessionStorage', storage())
  vi.clearAllMocks()
  account.fetchAccountQueue.mockResolvedValue(undefined)
})
afterEach(() => vi.unstubAllGlobals())

describe('queue kept on all my devices', () => {
  it('saves the queue to the account only for that choice', () => {
    const store = createPlayerStore()
    const stop = startPlayerPersistence(store)
    store.setState({ queue: queueOf('a') })
    expect(account.scheduleAccountQueueSave).not.toHaveBeenCalled()
    store.setState({ prefs: withKeep('account') })
    store.setState({ queue: queueOf('a', 'b') })
    expect(account.scheduleAccountQueueSave).toHaveBeenCalled()
    stop()
  })

  it('restores the account queue when this device has none', async () => {
    account.fetchAccountQueue.mockResolvedValue(
      createSnapshot(queueOf('x', 'y'), 30)
    )
    const store = createPlayerStore()
    store.setState({ prefs: withKeep('account') })
    const stop = startPlayerPersistence(store)
    await vi.waitFor(() =>
      expect(store.getState().queue.order).toEqual(['x', 'y'])
    )
    expect(store.getState().playback.status).toBe('paused')
    stop()
  })

  it('keeps the queue of this device when it already has one', async () => {
    account.fetchAccountQueue.mockResolvedValue(createSnapshot(queueOf('x'), 0))
    const store = createPlayerStore()
    store.setState({ prefs: withKeep('account'), queue: queueOf('a') })
    const stop = startPlayerPersistence(store)
    await Promise.resolve()
    expect(store.getState().queue.order).toEqual(['a'])
    stop()
  })

  it('never asks the account for any other choice', () => {
    const store = createPlayerStore()
    const stop = startPlayerPersistence(store)
    expect(account.fetchAccountQueue).not.toHaveBeenCalled()
    stop()
  })

  it('sends what is waiting when the page closes', () => {
    const listeners: Record<string, () => void> = {}
    vi.stubGlobal('addEventListener', (type: string, fn: () => void) => {
      listeners[type] = fn
    })
    vi.stubGlobal('removeEventListener', () => {})
    const store = createPlayerStore()
    store.setState({ prefs: withKeep('account') })
    const stop = startPlayerPersistence(store)
    listeners.pagehide?.()
    expect(account.flushAccountQueue).toHaveBeenCalled()
    stop()
  })
})
