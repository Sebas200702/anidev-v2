/**
 * The user-driven audio to video switch retries transient video errors
 * before it gives up with a notice.
 *
 * @module domains/player/__tests__/engines/audio/mode-switch-retry
 */
import { musicSessionStore } from '@player/engines/audio/session'
import {
  createMusicRig,
  makeReady,
} from '@player/__tests__/helpers/music-engine'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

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

const playing = async () => {
  const rig = createMusicRig()
  await rig.loadItem()
  await rig.engine.play()
  return rig
}

describe('audio to video switch retry', () => {
  it('reloads the video after one transient error and switches', async () => {
    const { engine, video, audio } = await playing()
    const switching = engine.setMode('video')
    video.emit('error')
    await vi.advanceTimersByTimeAsync(700)
    expect(video.load).toHaveBeenCalledTimes(2)
    makeReady(video)
    await vi.advanceTimersByTimeAsync(150)
    expect(await switching).toBe(true)
    expect(musicSessionStore.getState().mode).toBe('video')
    expect(musicSessionStore.getState().notice).toBeUndefined()
    expect(audio.pause).toHaveBeenCalled()
  })

  it('still fails once, with the notice, when every retry fails', async () => {
    const { engine, video, audio } = await playing()
    const switching = engine.setMode('video')
    video.emit('error')
    await vi.advanceTimersByTimeAsync(700)
    video.emit('error')
    await vi.advanceTimersByTimeAsync(1900)
    video.emit('error')
    expect(await switching).toBe(false)
    // Three attempts plus the cleanup that empties the failed element.
    expect(video.load).toHaveBeenCalledTimes(4)
    // Paused for the switch, then given back its sound.
    expect(audio.paused).toBe(false)
    expect(musicSessionStore.getState().notice).toBe('video-failed')
  })

  it('does not retry once a newer change superseded the switch', async () => {
    const { engine, video } = await playing()
    const switching = engine.setMode('video')
    video.emit('error')
    void engine.setMode('audio')
    await vi.advanceTimersByTimeAsync(0)
    const loads = video.load.mock.calls.length
    await vi.advanceTimersByTimeAsync(5000)
    await switching
    expect(video.load).toHaveBeenCalledTimes(loads)
  })
})
