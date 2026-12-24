/**
 * A video that keeps failing mid-playback hands the track to its audio.
 *
 * @module domains/player/__tests__/engines/audio/video-midplayback-failure
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  musicSessionStore,
  readMusicPrefs,
  writeMusicPrefs,
} from '@player/engines/audio/session'
import {
  createMusicRig,
  makeReady,
  videoItem,
} from '@player/__tests__/helpers/music-engine'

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

const playingVideo = async () => {
  writeMusicPrefs({ mode: 'video' })
  const rig = createMusicRig()
  await rig.loadItem(videoItem())
  await rig.engine.play()
  rig.video.currentTime = 40
  return rig
}

describe('persistent video failure mid-playback', () => {
  it('falls back to the audio at the position, playing, with a notice', async () => {
    const { video, audio } = await playingVideo()
    video.error = { code: 2 }
    for (let i = 0; i < 6; i += 1) {
      video.emit('error')
      await vi.advanceTimersByTimeAsync(5000)
    }
    expect(audio.src).toContain('/audio')
    audio.currentTime = 0
    audio.emit('loadedmetadata')
    makeReady(audio)
    await vi.advanceTimersByTimeAsync(10)
    expect(audio.currentTime).toBe(40)
    expect(audio.paused).toBe(false)
    expect(musicSessionStore.getState()).toMatchObject({
      mode: 'audio',
      isBuffering: false,
      notice: 'video-failed',
    })
    expect(readMusicPrefs().mode).toBe('video')
  })

  it('stays paused on the audio when the viewer had paused', async () => {
    const { engine, video, audio } = await playingVideo()
    await engine.pause()
    video.error = { code: 2 }
    for (let i = 0; i < 6; i += 1) {
      video.emit('error')
      await vi.advanceTimersByTimeAsync(5000)
    }
    makeReady(audio)
    await vi.advanceTimersByTimeAsync(10)
    expect(audio.paused).toBe(true)
    expect(musicSessionStore.getState().mode).toBe('audio')
  })

  it('waits for a slow video instead of leaving it for the audio', async () => {
    const { video, audio } = await playingVideo()
    video.emit('waiting')
    await vi.advanceTimersByTimeAsync(120_000)
    expect(audio.src).toBe('')
    expect(musicSessionStore.getState().mode).toBe('video')
  })

  it('still retries a single transient error and keeps the video', async () => {
    const { video, audio } = await playingVideo()
    video.error = { code: 2 }
    video.emit('error')
    await vi.advanceTimersByTimeAsync(1100)
    expect(video.load).toHaveBeenCalledTimes(2)
    expect(audio.src).toBe('')
    expect(musicSessionStore.getState().mode).toBe('video')
  })
})
