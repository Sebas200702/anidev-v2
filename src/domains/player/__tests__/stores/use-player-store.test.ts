import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_PREFS,
  PREFS_STORAGE_KEY,
  QUEUE_STORAGE_KEY,
} from '@player/constants'
import { writePrefs, writeQueueSnapshot } from '@player/services/persistence'
import { createPlayerStore } from '@player/stores/use-player-store/store'
import { startPlayerPersistence } from '@player/stores/use-player-store/persist'
import { queueOf } from '../helpers/queue'

const createStorage = () => {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  }
}

describe('player store', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createStorage())
    vi.stubGlobal('sessionStorage', createStorage())
  })
  afterEach(() => vi.unstubAllGlobals())

  it('starts empty with default prefs and idle playback', () => {
    const { queue, playback, ui, prefs } = createPlayerStore().getState()
    expect(queue.order).toEqual([])
    expect(playback.status).toBe('idle')
    expect(ui.layerMode).toBe('hidden')
    expect(prefs).toEqual(DEFAULT_PREFS)
  })

  it('restores the saved queue paused at the saved position', () => {
    writeQueueSnapshot(queueOf('a', 'b'), 73)
    writePrefs({ ...DEFAULT_PREFS, volume: 0.3 })
    const { queue, playback, prefs } = createPlayerStore().getState()
    expect(queue.order).toEqual(['a', 'b'])
    expect(playback).toMatchObject({ uid: 'a', status: 'paused' })
    expect(playback.positionAt.position).toBe(73)
    expect(prefs.volume).toBe(0.3)
  })

  it('persists queue and prefs changes', () => {
    const store = createPlayerStore()
    const stop = startPlayerPersistence(store)
    store.setState({ queue: queueOf('a') })
    expect(sessionStorage.getItem(QUEUE_STORAGE_KEY)).toContain('"order":["a"]')
    store.setState({ prefs: { ...DEFAULT_PREFS, volume: 0.5 } })
    expect(localStorage.getItem('anidev:player:prefs')).toContain(
      '"volume":0.5'
    )
    stop()
  })

  it('keeps the queue on this device by default and only in the tab when asked', () => {
    const store = createPlayerStore()
    const stop = startPlayerPersistence(store)
    store.setState({ queue: queueOf('a') })
    expect(localStorage.getItem(QUEUE_STORAGE_KEY)).toContain('"order":["a"]')
    const { prefs } = store.getState()
    store.setState({
      prefs: { ...prefs, queue: { ...prefs.queue, keep: 'session' } },
    })
    expect(localStorage.getItem(QUEUE_STORAGE_KEY)).toBeNull()
    expect(sessionStorage.getItem(QUEUE_STORAGE_KEY)).toContain('"order":["a"]')
    stop()
  })

  it('adopts prefs written by another tab without writing them back', () => {
    const listeners: Record<string, (event: unknown) => void> = {}
    vi.stubGlobal('addEventListener', (type: string, fn: never) => {
      listeners[type] = fn
    })
    vi.stubGlobal('removeEventListener', () => {})
    const store = createPlayerStore()
    const stop = startPlayerPersistence(store)
    const setItem = vi.spyOn(localStorage, 'setItem')
    writePrefs({ ...DEFAULT_PREFS, volume: 0.2 })
    setItem.mockClear()
    listeners.storage({ key: PREFS_STORAGE_KEY })
    expect(store.getState().prefs.volume).toBe(0.2)
    expect(setItem).not.toHaveBeenCalled()
    listeners.storage({ key: 'other' })
    stop()
  })
})
