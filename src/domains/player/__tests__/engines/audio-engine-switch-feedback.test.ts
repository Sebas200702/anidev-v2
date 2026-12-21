/**
 * Feedback of the audio to video switch: loader events and failure notices.
 *
 * @module domains/player/__tests__/engines/audio-engine-switch-feedback
 */
import type { EngineEvent } from '@player/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { VIDEO_LOAD_TIMEOUT_MS } from '@player/engines/audio/constants'
import { musicSessionStore } from '@player/engines/audio/session'
import {
  createMusicRig,
  makeReady,
} from '@player/__tests__/helpers/music-engine'
import { failEveryAttempt } from '@player/__tests__/engines/audio/fail-video'

const stubProbe = (status: number | Error) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (String(url).includes('/sources')) return { ok: false }
      if (status instanceof Error) throw status
      return { ok: status < 400, status }
    })
  )

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const collect = (engine: {
  subscribe: (l: (e: EngineEvent) => void) => void
}) => {
  const events: EngineEvent[] = []
  engine.subscribe((event) => events.push(event))
  return events
}

describe('music engine switch feedback', () => {
  it('emits switching true at the click and false when ready', async () => {
    const { engine, video, loadItem } = createMusicRig()
    await loadItem()
    await engine.play()
    const events = collect(engine)
    const switching = engine.setMode('video')
    expect(events).toContainEqual({ type: 'switching', isSwitching: true })
    makeReady(video)
    await vi.advanceTimersByTimeAsync(150)
    await switching
    expect(events.at(-1)).toEqual({ type: 'switching', isSwitching: false })
  })

  it('emits switching false after a failed switch', async () => {
    stubProbe(503)
    const { engine, video, loadItem } = createMusicRig()
    await loadItem()
    await engine.play()
    const events = collect(engine)
    const switching = engine.setMode('video')
    await failEveryAttempt(video)
    await switching
    expect(events.at(-1)).toEqual({ type: 'switching', isSwitching: false })
  })

  it.each([400, 404])(
    'words a missing video (%s) as no-video',
    async (code) => {
      stubProbe(code)
      const { engine, video, loadItem } = createMusicRig()
      await loadItem()
      await engine.play()
      const switching = engine.setMode('video')
      await failEveryAttempt(video)
      await switching
      expect(musicSessionStore.getState().notice).toBe('no-video')
    }
  )

  it.each([503, 429, 416, new Error('offline')])(
    'words a transient failure (%s) as video-failed, not as no video',
    async (status) => {
      stubProbe(status)
      const { engine, audio, video, loadItem } = createMusicRig()
      await loadItem()
      await engine.play()
      const switching = engine.setMode('video')
      await failEveryAttempt(video)
      await switching
      expect(musicSessionStore.getState()).toMatchObject({
        notice: 'video-failed',
        mode: 'audio',
        hasVideo: true,
      })
      // Paused for the switch, then given back its sound.
      expect(audio.paused).toBe(false)
    }
  )

  it('gives up on a video that never gets ready and keeps the audio', async () => {
    stubProbe(200)
    const { engine, audio, video, loadItem } = createMusicRig()
    await loadItem()
    await engine.play()
    const switching = engine.setMode('video')
    await vi.advanceTimersByTimeAsync(VIDEO_LOAD_TIMEOUT_MS + 1)
    expect(await switching).toBe(false)
    expect(musicSessionStore.getState()).toMatchObject({
      notice: 'video-failed',
      isSwitching: false,
      pendingMode: undefined,
      mode: 'audio',
    })
    // Paused for the switch, then given back its sound.
    expect(audio.paused).toBe(false)
    expect(video.removeAttribute).toHaveBeenCalledWith('src')
  })

  it('cancels a pending video switch when Audio is chosen again, without touching the audio', async () => {
    const { engine, audio, video, loadItem } = createMusicRig()
    await loadItem()
    await engine.play()
    audio.currentTime = 17
    const loadsBefore = audio.load.mock.calls.length
    const first = engine.setMode('video')
    expect(await engine.setMode('audio')).toBe(true)
    await first
    expect(audio.load.mock.calls).toHaveLength(loadsBefore)
    expect(audio.paused).toBe(false)
    expect(audio.currentTime).toBe(17)
    expect(video.removeAttribute).toHaveBeenCalledWith('src')
    expect(musicSessionStore.getState()).toMatchObject({
      mode: 'audio',
      pendingMode: undefined,
      isSwitching: false,
      notice: undefined,
    })
    makeReady(video)
    await vi.advanceTimersByTimeAsync(300)
    expect(musicSessionStore.getState().mode).toBe('audio')
    expect(video.play).not.toHaveBeenCalled()
  })

  it('keeps the audio playing through six rapid toggles', async () => {
    const { engine, audio, video, loadItem } = createMusicRig()
    await loadItem()
    await engine.play()
    const calls = ['video', 'audio', 'video', 'audio', 'video', 'audio'].map(
      (mode) => engine.setMode(mode as 'audio' | 'video')
    )
    await Promise.all(calls)
    makeReady(video)
    await vi.advanceTimersByTimeAsync(300)
    expect(audio.paused).toBe(false)
    expect(musicSessionStore.getState()).toMatchObject({
      mode: 'audio',
      isSwitching: false,
      notice: undefined,
    })
  })
})
