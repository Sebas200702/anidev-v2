/**
 * Adversarial probes of the music mode switch: rapid toggles, warm engines,
 * aborted loads and destroy mid-switch.
 *
 * @module domains/player/__tests__/engines/audio/mode-switch-probes
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  musicSessionStore,
  readMusicPrefs,
  writeMusicPrefs,
} from '@player/engines/audio/session'
import type { MusicItem } from '@player/types'
import {
  createMusicRig,
  makeReady,
  musicItem,
} from '@player/__tests__/helpers/music-engine'

const next: MusicItem = {
  ...musicItem,
  uid: 'u2',
  resourceId: 'music:8',
  payload: { musicId: 8, mode: 'audio' },
}
const st = () => musicSessionStore.getState()

beforeEach(() => {
  vi.useFakeTimers()
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  })
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: false, status: 503 }))
  )
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const playing = async () => {
  const rig = createMusicRig()
  await rig.loadItem()
  await rig.engine.play()
  return rig
}

const heldAudio = async () => {
  writeMusicPrefs({ mode: 'audio' })
  const rig = createMusicRig()
  rig.engine.hold()
  await rig.loadItem(next)
  return rig
}

describe('rapid mode toggles', () => {
  it('starts a switch for video -> audio -> video in one tick', async () => {
    const { engine } = await playing()
    void engine.setMode('video')
    void engine.setMode('audio')
    void engine.setMode('video')
    await vi.advanceTimersByTimeAsync(0)
    expect(st().pendingMode).toBe('video')
    expect(st().isSwitching).toBe(true)
  })
})

describe('warm engine toggled before publish', () => {
  it('ends in audio without a switch when audio is chosen back', async () => {
    const rig = await heldAudio()
    writeMusicPrefs({ mode: 'video' })
    writeMusicPrefs({ mode: 'audio' })
    await vi.advanceTimersByTimeAsync(0)
    rig.engine.publish?.()
    await vi.advanceTimersByTimeAsync(500)
    expect(st()).toMatchObject({ mode: 'audio', isSwitching: false })
  })

  it('ends in audio when the video was still loading', async () => {
    const rig = await heldAudio()
    writeMusicPrefs({ mode: 'video' })
    writeMusicPrefs({ mode: 'audio' })
    await vi.advanceTimersByTimeAsync(0)
    rig.engine.publish?.()
    makeReady(rig.video)
    await vi.advanceTimersByTimeAsync(500)
    expect(readMusicPrefs().mode).toBe('audio')
    expect(st().mode).toBe('audio')
  })
})

describe('aborted and destroyed engines', () => {
  it('does not leave buffering on after an aborted load', async () => {
    const { engine } = createMusicRig()
    const abort = new AbortController()
    const loading = engine.load(next, { signal: abort.signal }).catch(() => {})
    abort.abort()
    await vi.advanceTimersByTimeAsync(0)
    await loading
    expect(st().isBuffering).toBe(false)
  })

  it('writes no notice when destroyed during a switch', async () => {
    const { engine } = await playing()
    void engine.setMode('video')
    engine.destroy()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(st().notice).toBeUndefined()
  })
})
