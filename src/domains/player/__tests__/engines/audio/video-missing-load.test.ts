/**
 * A track without video goes to its audio at once; transient failures retry.
 *
 * @module domains/player/__tests__/engines/audio/video-missing-load
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { musicSessionStore } from '@player/engines/audio/session'
import {
  createMusicRig,
  makeReady,
  videoItem,
} from '@player/__tests__/helpers/music-engine'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
beforeEach(() => vi.useFakeTimers())

const stubFetch = (sources: unknown, videoStatus: number) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      url.includes('/sources')
        ? sources
        : { ok: videoStatus < 400, status: videoStatus }
    )
  )
const NO_VIDEO = {
  ok: true,
  json: async () => ({ data: { sources: [{ version: 1, audioUrl: '/a' }] } }),
}
const UNKNOWN = new Promise(() => {})

const loadVideo = () => {
  const rig = createMusicRig()
  const pending = rig.engine.load(videoItem(), {
    signal: new AbortController().signal,
  })
  return { ...rig, pending }
}

describe('video that does not exist', () => {
  it('plays the audio at once when the sources show no video', async () => {
    stubFetch(NO_VIDEO, 404)
    const { video, audio, pending } = loadVideo()
    await vi.advanceTimersByTimeAsync(0)
    video.error = { code: 4 }
    video.emit('error')
    await vi.advanceTimersByTimeAsync(10)
    expect(audio.src).toContain('/audio')
    expect(video.src).toBe('')
    expect(video.load).toHaveBeenCalledTimes(2)
    makeReady(audio)
    await pending
    expect(musicSessionStore.getState().mode).toBe('audio')
  })

  it('plays the audio at once on a 404 while the sources are unknown', async () => {
    stubFetch(UNKNOWN, 404)
    const { video, audio, pending } = loadVideo()
    video.error = { code: 4 }
    video.emit('error')
    await vi.advanceTimersByTimeAsync(10)
    expect(audio.src).toContain('/audio')
    expect(video.src).toBe('')
    expect(video.load).toHaveBeenCalledTimes(2)
    makeReady(audio)
    await pending
  })

  it('keeps retrying a transient 503', async () => {
    stubFetch(UNKNOWN, 503)
    const { video, audio, pending } = loadVideo()
    video.error = { code: 4 }
    video.emit('error')
    await vi.advanceTimersByTimeAsync(700)
    expect(video.load).toHaveBeenCalledTimes(2)
    expect(audio.src).toBe('')
    makeReady(video)
    await pending
  })
})
