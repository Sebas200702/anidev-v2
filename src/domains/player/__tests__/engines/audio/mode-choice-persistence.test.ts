/**
 * The viewer's Audio/Video choice is stored when made and followed by the
 * next tracks, warm engines included.
 *
 * @module domains/player/__tests__/engines/audio/mode-choice-persistence
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  musicSessionStore,
  readMusicPrefs,
} from '@player/engines/audio/session'
import type { MusicItem } from '@player/types'
import {
  createMusicRig,
  makeReady,
  musicItem,
} from '@player/__tests__/helpers/music-engine'
import { failEveryAttempt } from '@player/__tests__/engines/audio/fail-video'

const next: MusicItem = {
  ...musicItem,
  uid: 'u2',
  resourceId: 'music:8',
  payload: { musicId: 8, mode: 'audio' },
}
const options = () => ({ signal: new AbortController().signal })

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

describe('mode choice persistence', () => {
  it('stores the choice at the click and starts the next track in video', async () => {
    const { engine, video, loadItem } = createMusicRig()
    await loadItem()
    void engine.setMode('video')
    expect(readMusicPrefs().mode).toBe('video')
    const loading = engine.load(next, options())
    makeReady(video)
    await loading
    expect(video.src).toBe('/media/music/8/video')
    expect(musicSessionStore.getState().mode).toBe('video')
  })

  it('keeps Video preferred when one track falls back to audio', async () => {
    const { engine, audio, video, loadItem } = createMusicRig()
    await loadItem()
    const switching = engine.setMode('video')
    await failEveryAttempt(video)
    await switching
    expect(readMusicPrefs().mode).toBe('video')
    const loading = engine.load(next, options())
    expect(video.src).toBe('/media/music/8/video')
    makeReady(video)
    await loading
    expect(audio.src).toBe('/media/music/7/audio')
  })

  it('moves a warm engine prepared in audio to a Video chosen afterwards', async () => {
    const audible = createMusicRig()
    await audible.loadItem(musicItem)
    const warm = createMusicRig()
    warm.engine.hold()
    await warm.loadItem(next)
    void audible.engine.setMode('video')
    expect(warm.video.src).toBe('/media/music/8/video')
    makeReady(warm.video)
    await vi.advanceTimersByTimeAsync(300)
    warm.engine.publish()
    expect(musicSessionStore.getState()).toMatchObject({
      musicId: 8,
      mode: 'video',
    })
  })
})
