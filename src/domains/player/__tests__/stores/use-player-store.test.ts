import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_PREFS, QUEUE_STORAGE_KEY } from '@player/constants'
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
  beforeEach(() => vi.stubGlobal('localStorage', createStorage()))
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
    expect(localStorage.getItem(QUEUE_STORAGE_KEY)).toContain('"order":["a"]')
    store.setState({ prefs: { ...DEFAULT_PREFS, volume: 0.5 } })
    expect(localStorage.getItem('anidev:player:prefs')).toContain(
      '"volume":0.5'
    )
    stop()
  })
})
