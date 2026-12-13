import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_PREFS, PREFS_STORAGE_KEY } from '@player/constants'
import {
  readPrefs,
  readQueueSnapshot,
  writePrefs,
  writeQueueSnapshot,
} from '@player/services/persistence'
import { queueOf } from '../helpers/queue'

const createStorage = () => {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  }
}

describe('persistence', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createStorage())
    vi.stubGlobal('sessionStorage', createStorage())
  })
  afterEach(() => vi.unstubAllGlobals())

  it('round-trips prefs', () => {
    const prefs = { ...DEFAULT_PREFS, volume: 0.4, crossfadeSeconds: 6 }
    writePrefs(prefs)
    expect(readPrefs()).toEqual(prefs)
  })

  it('keeps a valid mini width and the float preference', () => {
    const prefs = {
      ...DEFAULT_PREFS,
      floatOnScroll: true,
      mini: { ...DEFAULT_PREFS.mini, width: 420 },
    }
    writePrefs(prefs)
    expect(readPrefs()).toEqual(prefs)
  })

  it('hydrates a snapshot that still holds the removed hover key', () => {
    localStorage.setItem(
      PREFS_STORAGE_KEY,
      JSON.stringify({ volume: 0.4, previewOnHover: false })
    )
    const prefs = readPrefs()
    expect(prefs.volume).toBe(0.4)
    expect(prefs).not.toHaveProperty('previewOnHover')
  })

  it('resets a mini width stored by an older version', () => {
    localStorage.setItem(
      PREFS_STORAGE_KEY,
      JSON.stringify({ mini: { width: 28 } })
    )
    expect(readPrefs().mini.width).toBe(DEFAULT_PREFS.mini.width)
    expect(readPrefs().floatOnScroll).toBe(false)
  })

  it('falls back to defaults for missing, corrupt or invalid prefs', () => {
    expect(readPrefs()).toEqual(DEFAULT_PREFS)
    localStorage.setItem(PREFS_STORAGE_KEY, '{nope')
    expect(readPrefs()).toEqual(DEFAULT_PREFS)
    localStorage.setItem(
      PREFS_STORAGE_KEY,
      JSON.stringify({ volume: 9, video: { resume: 'bogus' } })
    )
    const prefs = readPrefs()
    expect(prefs.volume).toBe(1)
    expect(prefs.video.resume).toBe('auto')
  })

  it('keeps the max quality mode and drops unknown ones', () => {
    const store = (mode: string) =>
      localStorage.setItem(
        PREFS_STORAGE_KEY,
        JSON.stringify({ video: { quality: { mode, height: 720 } } })
      )
    store('max')
    expect(readPrefs().video.quality).toEqual({ mode: 'max', height: 720 })
    store('ultra')
    expect(readPrefs().video.quality.mode).toBe('auto')
  })

  it('never throws when storage is unavailable or full', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('quota')
      },
    })
    expect(readPrefs()).toEqual(DEFAULT_PREFS)
    expect(() => writePrefs(DEFAULT_PREFS)).not.toThrow()
    vi.stubGlobal('sessionStorage', localStorage)
    expect(readQueueSnapshot()).toBeUndefined()
    expect(() => writeQueueSnapshot(queueOf('a'), 1)).not.toThrow()
  })

  it('keeps the queue per tab: sessionStorage only, a new tab starts empty', () => {
    writeQueueSnapshot(queueOf('a', 'b'), 9)
    expect(sessionStorage.getItem('anidev:player:queue')).toContain('"a"')
    expect(localStorage.getItem('anidev:player:queue')).toBeNull()
    vi.stubGlobal('sessionStorage', createStorage())
    expect(readQueueSnapshot()).toBeUndefined()
  })

  it('round-trips the queue snapshot with the playback position', () => {
    const queue = queueOf('a', 'b')
    writeQueueSnapshot(queue, 42)
    const snapshot = readQueueSnapshot()
    expect(snapshot?.position).toBe(42)
    expect(snapshot?.queue).toEqual({ ...queue, restartNonce: 0 })
  })

  it('rejects a snapshot with an unknown version or broken lists', () => {
    sessionStorage.setItem(
      'anidev:player:queue',
      JSON.stringify({ version: 9 })
    )
    expect(readQueueSnapshot()).toBeUndefined()
    writeQueueSnapshot({ ...queueOf('a'), cursor: 5 }, 0)
    expect(readQueueSnapshot()).toBeUndefined()
  })
})
