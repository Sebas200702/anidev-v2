/**
 * The viewer's Audio/Video choice carries over to the next tracks.
 *
 * @module domains/player/__tests__/engines/audio-engine-mode-preference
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
} from '@player/__tests__/helpers/music-engine'

const stubStorage = () => {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  })
}

beforeEach(() => {
  vi.useFakeTimers()
  stubStorage()
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: false, status: 503 }))
  )
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('music mode preference', () => {
  it('keeps the mode when it is written', () => {
    writeMusicPrefs({ mode: 'video' })
    expect(readMusicPrefs()).toEqual({ mode: 'video' })
  })

  it('defaults to audio', () => {
    expect(readMusicPrefs().mode).toBe('audio')
  })

  it('stores Video once the switch succeeded', async () => {
    const { engine, video, loadItem } = createMusicRig()
    await loadItem()
    const switching = engine.setMode('video')
    makeReady(video)
    await vi.advanceTimersByTimeAsync(300)
    await switching
    expect(readMusicPrefs().mode).toBe('video')
  })

  it('stores Audio again when the viewer goes back', async () => {
    const rig = createMusicRig()
    const { engine, audio, loadItem } = rig
    await loadItem()
    const toVideo = engine.setMode('video')
    makeReady(rig.video)
    await vi.advanceTimersByTimeAsync(300)
    await toVideo
    const switching = engine.setMode('audio')
    makeReady(audio)
    await vi.advanceTimersByTimeAsync(300)
    await switching
    expect(readMusicPrefs().mode).toBe('audio')
  })

  it('loads the next audio-mode track as video when Video is preferred', async () => {
    writeMusicPrefs({ mode: 'video' })
    const { engine, audio, video } = createMusicRig()
    const { musicItem } = await import('@player/__tests__/helpers/music-engine')
    const loading = engine.load(musicItem, {
      signal: new AbortController().signal,
    })
    makeReady(video)
    await loading
    expect(video.src).toBe('/media/music/7/video')
    expect(audio.src).toBe('')
    expect(musicSessionStore.getState().mode).toBe('video')
  })

  it('falls back to the audio with a notice when that track has no video', async () => {
    writeMusicPrefs({ mode: 'video' })
    const { engine, audio, video } = createMusicRig()
    const { musicItem } = await import('@player/__tests__/helpers/music-engine')
    const loading = engine.load(musicItem, {
      signal: new AbortController().signal,
    })
    // The video is retried twice before the track gives up on it.
    for (const wait of [700, 1900, 0]) {
      video.emit('error')
      await vi.advanceTimersByTimeAsync(wait)
    }
    makeReady(audio)
    await loading
    expect(audio.src).toBe('/media/music/7/audio')
    expect(musicSessionStore.getState()).toMatchObject({
      mode: 'audio',
      notice: 'video-failed',
    })
    expect(readMusicPrefs().mode).toBe('video')
  })
})
