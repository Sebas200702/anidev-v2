import { LOCAL_PROGRESS_CAP, LOCAL_PROGRESS_KEY } from '@player/constants'
import {
  loadSavedProgress,
  resetAuthState,
  readLocalProgress,
  writeLocalProgress,
} from '@player/engines/episode/progress'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const stubStorage = () => {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  })
}

const respond = (status: number, data: unknown = []) =>
  vi.fn(async () => new Response(JSON.stringify({ data }), { status }))

const entry = (progressSeconds: number, completed = false) => ({
  episodeNumber: 3,
  progressSeconds,
  durationSeconds: 1440,
  completed,
})

describe('local progress', () => {
  beforeEach(stubStorage)
  afterEach(() => vi.unstubAllGlobals())

  it('stores and reads a position', () => {
    writeLocalProgress(1, 3, 61.9, 1440.2, 5)
    expect(readLocalProgress(1, 3)).toEqual({
      seconds: 61,
      duration: 1440,
      updatedAt: 5,
    })
    expect(readLocalProgress(1, 4)).toBeUndefined()
  })

  it('keeps only the newest entries', () => {
    for (let i = 0; i <= LOCAL_PROGRESS_CAP; i += 1)
      writeLocalProgress(1, i + 1, 30, 100, i)
    const map = JSON.parse(
      localStorage.getItem(`${LOCAL_PROGRESS_KEY}:guest`) ?? '{}'
    )
    expect(Object.keys(map)).toHaveLength(LOCAL_PROGRESS_CAP)
    expect(readLocalProgress(1, 1)).toBeUndefined()
  })

  it('merges on write so entries from other tabs are not dropped', () => {
    writeLocalProgress(1, 1, 10, 100, 1)
    const map = JSON.parse(
      localStorage.getItem(`${LOCAL_PROGRESS_KEY}:guest`) ?? '{}'
    )
    map['2:5'] = { seconds: 7, duration: 90, updatedAt: 2 }
    localStorage.setItem(`${LOCAL_PROGRESS_KEY}:guest`, JSON.stringify(map))
    writeLocalProgress(1, 2, 20, 100, 3)
    expect(readLocalProgress(2, 5)?.seconds).toBe(7)
    expect(readLocalProgress(1, 1)?.seconds).toBe(10)
    expect(readLocalProgress(1, 2)?.seconds).toBe(20)
  })

  it('survives corrupt or blocked storage', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => '{nope',
      setItem: () => {
        throw new Error('quota')
      },
    })
    expect(readLocalProgress(1, 1)).toBeUndefined()
    expect(() => writeLocalProgress(1, 1, 30, 100)).not.toThrow()
  })
})

describe('loadSavedProgress', () => {
  beforeEach(stubStorage)
  afterEach(() => vi.unstubAllGlobals())

  it('uses the account progress when signed in', async () => {
    writeLocalProgress(1, 3, 10, 100)
    expect(await loadSavedProgress(1, 3, respond(200, [entry(242)]))).toEqual({
      seconds: 242,
      duration: 1440,
    })
  })

  it('treats a completed episode as nothing to resume', async () => {
    const saved = await loadSavedProgress(
      1,
      3,
      respond(200, [entry(1400, true)])
    )
    expect(saved?.seconds).toBe(0)
  })

  it('falls back to this device for anonymous viewers', async () => {
    writeLocalProgress(1, 3, 90, 1440)
    expect(await loadSavedProgress(1, 3, respond(401))).toEqual({
      seconds: 90,
      duration: 1440,
    })
    const failing = vi.fn().mockRejectedValue(new Error('offline'))
    expect(await loadSavedProgress(1, 9, failing)).toBeUndefined()
  })

  it('never asks the account when the dock says the viewer is anonymous', async () => {
    vi.stubGlobal('document', {
      querySelector: () => ({ dataset: { signedIn: 'false' } }),
    })
    writeLocalProgress(1, 3, 90, 1440)
    const fetchImpl = respond(200, [entry(242)])
    expect(await loadSavedProgress(1, 3, fetchImpl)).toEqual({
      seconds: 90,
      duration: 1440,
    })
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('stops calling the account after a 401', async () => {
    resetAuthState()
    const fetchImpl = respond(401)
    await loadSavedProgress(1, 3, fetchImpl)
    await loadSavedProgress(1, 3, fetchImpl)
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    resetAuthState()
  })
})
