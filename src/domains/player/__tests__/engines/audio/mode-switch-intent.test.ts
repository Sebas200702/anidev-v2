/**
 * Audio/video switch: the audio stops at once and the latest intent wins.
 *
 * @module domains/player/__tests__/engines/audio/mode-switch-intent
 */
import type { EngineEvent } from '@player/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { musicSessionStore } from '@player/engines/audio/session'
import {
  createMusicRig,
  makeReady,
} from '@player/__tests__/helpers/music-engine'
import { failEveryAttempt } from '@player/__tests__/engines/audio/fail-video'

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

describe('music mode switch intent', () => {
  it('pauses the audio at once and exposes the loading state', async () => {
    const { engine, audio } = await playing()
    void engine.setMode('video')
    expect(audio.paused).toBe(true)
    expect(musicSessionStore.getState()).toMatchObject({
      isSwitching: true,
      pendingMode: 'video',
    })
  })

  it('starts the video at the captured position', async () => {
    const { engine, audio, video } = await playing()
    audio.currentTime = 42
    const switching = engine.setMode('video')
    video.emit('loadedmetadata')
    video.emit('canplay')
    await vi.advanceTimersByTimeAsync(300)
    expect(await switching).toBe(true)
    expect(video.currentTime).toBe(42)
    expect(video.paused).toBe(false)
    expect(audio.paused).toBe(true)
  })

  it('stays paused when the viewer pauses during the switch', async () => {
    const { engine, video } = await playing()
    const switching = engine.setMode('video')
    engine.pause()
    makeReady(video)
    await vi.advanceTimersByTimeAsync(300)
    await switching
    expect(video.play).not.toHaveBeenCalled()
  })

  it('plays the video when the viewer presses play during the switch', async () => {
    const { engine, audio, video } = await playing()
    const switching = engine.setMode('video')
    engine.pause()
    await engine.play()
    expect(audio.paused).toBe(true)
    makeReady(video)
    await vi.advanceTimersByTimeAsync(300)
    await switching
    expect(video.paused).toBe(false)
  })

  it('advances when the track ended during a switch that fails', async () => {
    const { engine, audio, video } = await playing()
    const events: EngineEvent[] = []
    engine.subscribe((event) => events.push(event))
    const switching = engine.setMode('video')
    audio.ended = true
    audio.emit('ended')
    await failEveryAttempt(video)
    await switching
    expect(events.filter((event) => event.type === 'ended')).toHaveLength(1)
  })

  it('resumes the audio when the failed switch was playing', async () => {
    const { engine, audio, video } = await playing()
    const switching = engine.setMode('video')
    await failEveryAttempt(video)
    await switching
    expect(audio.paused).toBe(false)
  })

  it('shares one change between two clicks on the same mode', async () => {
    const { engine, video } = await playing()
    const first = engine.setMode('video')
    const second = engine.setMode('video')
    makeReady(video)
    await vi.advanceTimersByTimeAsync(300)
    expect(await Promise.all([first, second])).toEqual([true, true])
    expect(video.load).toHaveBeenCalledTimes(1)
    expect(musicSessionStore.getState()).toMatchObject({
      mode: 'video',
      isSwitching: false,
    })
  })

  it('resumes the audio when the viewer clicks Audio during the switch', async () => {
    const { engine, audio } = await playing()
    void engine.setMode('video')
    await engine.setMode('audio')
    await vi.advanceTimersByTimeAsync(0)
    expect(audio.paused).toBe(false)
    expect(musicSessionStore.getState().isSwitching).toBe(false)
  })

  it('unloads the video when going back to audio', async () => {
    const { engine, audio, video } = await playing()
    const toVideo = engine.setMode('video')
    makeReady(video)
    await vi.advanceTimersByTimeAsync(300)
    await toVideo
    const toAudio = engine.setMode('audio')
    makeReady(audio)
    await vi.advanceTimersByTimeAsync(300)
    await toAudio
    expect(video.src).toBe('')
    expect(video.paused).toBe(true)
  })
})
