/**
 * A mode chosen while the track still loads applies to that load.
 *
 * @module domains/player/__tests__/engines/audio/mode-during-load
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { musicSessionStore } from '@player/engines/audio/session'
import {
  createMusicRig,
  makeReady,
  musicItem,
} from '@player/__tests__/helpers/music-engine'

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: false, status: 503 }))
  )
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const start = () => {
  const rig = createMusicRig()
  const pending = rig.engine.load(musicItem, {
    signal: new AbortController().signal,
  })
  return { ...rig, pending }
}

describe('mode chosen while the track loads', () => {
  it('finishes the load on the video as soon as it is ready', async () => {
    const { engine, audio, video, pending } = start()
    const switching = engine.setMode('video')
    await vi.advanceTimersByTimeAsync(0)
    makeReady(video)
    await pending
    expect(await switching).toBe(true)
    expect(musicSessionStore.getState().mode).toBe('video')
    expect(audio.src).toBe('')
    await engine.play()
    expect(video.paused).toBe(false)
  })

  it('keeps loading the audio when the choice is undone', async () => {
    const { engine, audio, video, pending } = start()
    void engine.setMode('video')
    await vi.advanceTimersByTimeAsync(0)
    void engine.setMode('audio')
    await vi.advanceTimersByTimeAsync(0)
    makeReady(audio)
    await pending
    expect(musicSessionStore.getState().mode).toBe('audio')
    expect(video.paused).toBe(true)
  })

  it('goes back to the audio when the video fails', async () => {
    const { engine, audio, video, pending } = start()
    void engine.setMode('video')
    await vi.advanceTimersByTimeAsync(0)
    video.error = { code: 4 }
    for (let i = 0; i < 4; i += 1) {
      video.emit('error')
      await vi.advanceTimersByTimeAsync(2000)
    }
    makeReady(audio)
    await pending
    expect(musicSessionStore.getState().mode).toBe('audio')
  })
})
