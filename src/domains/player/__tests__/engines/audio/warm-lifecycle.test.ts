/**
 * Lifecycle edge cases of a warm music engine.
 *
 * @module domains/player/__tests__/engines/audio/warm-lifecycle
 */
import {
  musicSessionStore,
  writeMusicPrefs,
} from '@player/engines/audio/session'
import { transferPlayback } from '@player/engines/audio/transfer'
import { FakeAudio } from '@player/__tests__/helpers/audio'
import {
  createMusicRig,
  makeReady,
  musicItem,
  videoItem,
} from '@player/__tests__/helpers/music-engine'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

beforeEach(() => {
  vi.useFakeTimers()
  const store = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  })
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: false, status: 503 }))
  )
})
afterEach(() => vi.useRealTimers())

describe('destroyed warm engine', () => {
  it('stops retrying the video and never falls back to audio', async () => {
    const rig = createMusicRig()
    rig.engine.hold()
    void rig.engine
      .load(videoItem(), { signal: new AbortController().signal })
      .catch(() => {})
    rig.video.emit('error')
    await vi.advanceTimersByTimeAsync(0)
    rig.engine.destroy()
    rig.video.load.mockClear()
    await vi.advanceTimersByTimeAsync(40_000)
    expect(rig.video.load).not.toHaveBeenCalled()
    expect(rig.audio.src).toBe('')
  })
})

describe('warm engine mode on publish', () => {
  it('applies the mode chosen while it was warming', async () => {
    writeMusicPrefs({ mode: 'audio' })
    const rig = createMusicRig()
    rig.engine.hold()
    await rig.loadItem(musicItem)
    writeMusicPrefs({ mode: 'video' })
    rig.engine.publish?.()
    await vi.advanceTimersByTimeAsync(0)
    expect(musicSessionStore.getState().pendingMode).toBe('video')
  })

  it('keeps the own mode of a video item', async () => {
    writeMusicPrefs({ mode: 'audio' })
    const rig = createMusicRig()
    rig.engine.hold()
    const pending = rig.engine.load(videoItem(), {
      signal: new AbortController().signal,
    })
    makeReady(rig.video)
    await pending
    rig.engine.publish?.()
    await vi.advanceTimersByTimeAsync(0)
    expect(musicSessionStore.getState().pendingMode).toBeUndefined()
    expect(musicSessionStore.getState().mode).toBe('video')
  })
})

describe('same-element transfer', () => {
  it('reverts the selection when play() rejects', async () => {
    const el = new FakeAudio()
    el.paused = false
    el.currentTime = 30
    el.play.mockRejectedValueOnce(new Error('blocked'))
    const onRevert = vi.fn()
    const graph = {
      connect: vi.fn(),
      setChannel: vi.fn(),
      rampChannel: vi.fn(),
    }
    const done = transferPlayback({
      from: el as never,
      to: el as never,
      url: '/x',
      graph: graph as never,
      rate: 1,
      signal: new AbortController().signal,
      onSwap: vi.fn(),
      onRevert,
    })
    const assertion = expect(done).rejects.toThrow('blocked')
    makeReady(el)
    await assertion
    expect(onRevert).toHaveBeenCalled()
  })
})
