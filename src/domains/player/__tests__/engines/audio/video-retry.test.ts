/**
 * A video that errors while loading is retried before the track falls back
 * to its audio.
 *
 * @module domains/player/__tests__/engines/audio/video-retry
 */
import { musicSessionStore } from '@player/engines/audio/session'
import {
  createMusicRig,
  makeReady,
  videoItem,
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
})

const start = () => {
  const rig = createMusicRig()
  const pending = rig.engine.load(videoItem(), {
    signal: new AbortController().signal,
  })
  return { ...rig, pending }
}

describe('video load retry', () => {
  it('reloads after one transient error and plays the video', async () => {
    const { video, audio, pending } = start()
    video.emit('error')
    await vi.advanceTimersByTimeAsync(700)
    expect(video.load).toHaveBeenCalledTimes(2)
    makeReady(video)
    await pending
    expect(audio.src).toBe('')
    expect(musicSessionStore.getState().mode).toBe('video')
  })

  it('falls back to the audio once every retry failed', async () => {
    const { video, audio, pending } = start()
    video.emit('error')
    await vi.advanceTimersByTimeAsync(700)
    video.emit('error')
    await vi.advanceTimersByTimeAsync(1900)
    video.emit('error')
    await vi.advanceTimersByTimeAsync(0)
    expect(audio.src).toContain('/audio')
    makeReady(audio)
    await pending
    expect(musicSessionStore.getState().mode).toBe('audio')
  })

  it('does not retry once the load was aborted', async () => {
    const rig = createMusicRig()
    const controller = new AbortController()
    const pending = rig.engine.load(videoItem(), { signal: controller.signal })
    const settled = expect(pending).rejects.toThrow()
    controller.abort()
    await settled
    rig.video.emit('error')
    await vi.advanceTimersByTimeAsync(5000)
    expect(rig.video.load).toHaveBeenCalledTimes(1)
  })
})
