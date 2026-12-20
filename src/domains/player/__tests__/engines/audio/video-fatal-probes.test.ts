/**
 * Probes of the mid-playback video fallback: intent, races and clean-up.
 *
 * @module domains/player/__tests__/engines/audio/video-fatal-probes
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  musicSessionStore,
  readMusicPrefs,
  resetMusicSession,
  writeMusicPrefs,
} from '@player/engines/audio/session'
import type { EngineEvent } from '@player/types'
import {
  createMusicRig,
  makeReady,
  videoItem,
} from '@player/__tests__/helpers/music-engine'

const st = () => musicSessionStore.getState()
beforeEach(() => {
  vi.useFakeTimers()
  resetMusicSession()
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => data.set(k, v),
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
const fatal = (v: { error: unknown; emit: (t: string) => void }) => {
  v.error = { code: 3 }
  v.emit('error')
}

describe('video fallback probes', () => {
  it('P1 user pauses while fallback loads audio -> audio must stay paused', async () => {
    const { engine, video, audio } = await playingVideo()
    fatal(video)
    await vi.advanceTimersByTimeAsync(0)
    await engine.pause()
    makeReady(audio)
    await vi.advanceTimersByTimeAsync(50)
    expect(audio.paused).toBe(true)
  })

  it('P1b user presses play while paused-then-fallback (no double)', async () => {
    const { engine, video, audio } = await playingVideo()
    await engine.pause()
    fatal(video) // paused video: onFatal still routes
    await vi.advanceTimersByTimeAsync(0)
    await engine.play()
    expect(video.paused).toBe(true) // frozen video must not resume
    makeReady(audio)
    await vi.advanceTimersByTimeAsync(50)
    expect(st().isBuffering).toBe(false)
  })

  it('P2 fatal during next-track load is not stuck', async () => {
    const { engine, video } = await playingVideo()
    const p = engine.load(videoItem({ musicId: 8 }), {
      signal: new AbortController().signal,
    })
    video.error = { code: 3 }
    video.emit('error')
    await vi.advanceTimersByTimeAsync(0)
    await vi.advanceTimersByTimeAsync(1500)
    video.error = null
    makeReady(video)
    await vi.advanceTimersByTimeAsync(10)
    await p
    await vi.advanceTimersByTimeAsync(100)
    expect(st().isBuffering).toBe(false)
    expect(st().notice ?? null).toBe(null)
  })

  it('P9 destroy during fallback: no notice, no play', async () => {
    const { engine, video, audio } = await playingVideo()
    fatal(video)
    await vi.advanceTimersByTimeAsync(0)
    engine.destroy()
    audio.play.mockClear()
    makeReady(audio)
    await vi.advanceTimersByTimeAsync(200)
    expect(audio.play).not.toHaveBeenCalled()
    expect(st().notice ?? null).not.toBe('video-failed')
  })

  it('P11 audio-only recovery unchanged: 3 retries then fatal; stall never fatal', async () => {
    const rig = createMusicRig()
    await rig.loadItem()
    await rig.engine.play()
    const events: EngineEvent[] = []
    rig.engine.subscribe((e) => events.push(e))
    rig.audio.emit('waiting')
    await vi.advanceTimersByTimeAsync(60_000)
    expect(events.filter((e) => e.type === 'error')).toHaveLength(0)
    rig.audio.error = { code: 2 }
    const loads0 = rig.audio.load.mock.calls.length
    for (const d of [1000, 2000, 4000]) {
      rig.audio.emit('error')
      await vi.advanceTimersByTimeAsync(d + 10)
    }
    expect(rig.audio.load.mock.calls.length - loads0).toBe(3)
    expect(events.filter((e) => e.type === 'error')).toHaveLength(0)
    rig.audio.emit('error')
    expect(events.filter((e) => e.type === 'error' && e.fatal)).toHaveLength(1)
  })

  it('P13 fatal twice (re-fire) while in fallback is single', async () => {
    const { video, audio } = await playingVideo()
    fatal(video)
    fatal(video)
    await vi.advanceTimersByTimeAsync(0)
    makeReady(audio)
    await vi.advanceTimersByTimeAsync(50)
    expect(audio.load.mock.calls.length).toBe(1)
  })

  it('P3b toggle video right after fatal: result + prefs', async () => {
    const { engine, video, audio } = await playingVideo()
    fatal(video)
    await vi.advanceTimersByTimeAsync(0)
    const sw = engine.setMode('video')
    makeReady(audio)
    makeReady(video)
    await vi.advanceTimersByTimeAsync(5000)
    makeReady(video)
    await vi.advanceTimersByTimeAsync(5000)
    expect(await sw).toBe(true)
    expect(st().mode).toBe('video')
    expect(readMusicPrefs().mode).toBe('video')
    expect(st().isSwitching).toBe(false)
  })
})
