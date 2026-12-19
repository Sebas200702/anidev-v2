/**
 * Audio/video mode switch of the music engine.
 *
 * @module domains/player/__tests__/engines/audio-engine-modes
 */
import type { EngineEvent } from '@player/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { musicSessionStore } from '@player/engines/audio/session'
import {
  createMusicRig,
  makeReady,
  videoItem,
} from '@player/__tests__/helpers/music-engine'
import { failEveryAttempt } from '@player/__tests__/engines/audio/fail-video'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('music engine modes', () => {
  it('loads a video-mode item into the video element', async () => {
    const { audio, video, loadItem } = createMusicRig()
    await loadItem(videoItem({ version: 2, resolution: '720p' }))
    expect(video.src).toBe('/media/music/7/video?version=2&resolution=720p')
    expect(audio.src).toBe('')
  })

  it('moves the position to the video and starts it only after canplay', async () => {
    const { engine, audio, video, loadItem } = createMusicRig()
    await loadItem()
    await engine.play()
    audio.currentTime = 42

    const switching = engine.setMode('video')
    expect(video.src).toBe('/media/music/7/video')
    expect(video.play).not.toHaveBeenCalled()
    expect(audio.pause).not.toHaveBeenCalled()

    makeReady(video)
    await vi.advanceTimersByTimeAsync(0)
    expect(video.currentTime).toBe(42)
    expect(video.play).toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(150)
    expect(await switching).toBe(true)
    expect(audio.pause).toHaveBeenCalled()
  })

  it('crossfades the two channels over 150 ms', async () => {
    const { engine, video, context, loadItem } = createMusicRig()
    await loadItem()
    await engine.play()
    const switching = engine.setMode('video')
    makeReady(video)
    await vi.advanceTimersByTimeAsync(150)
    await switching
    const [outgoing, incoming] = [context.channel(0), context.channel(1)]
    expect(outgoing.linearRampToValueAtTime).toHaveBeenCalledWith(0, 0.15)
    expect(incoming.linearRampToValueAtTime).toHaveBeenCalledWith(1, 0.15)
  })

  it('switches while paused without starting playback', async () => {
    const { engine, audio, video, loadItem } = createMusicRig()
    await loadItem()
    audio.currentTime = 12
    const switching = engine.setMode('video')
    makeReady(video)
    expect(await switching).toBe(true)
    expect(video.currentTime).toBe(12)
    expect(video.play).not.toHaveBeenCalled()
    expect(engine.getSnapshot().position).toBe(12)
  })

  it('reports only the active element after a switch', async () => {
    const { engine, audio, video, loadItem } = createMusicRig()
    await loadItem()
    const events: EngineEvent[] = []
    const switching = engine.setMode('video')
    makeReady(video)
    await switching
    engine.subscribe((event) => events.push(event))
    audio.emit('timeupdate')
    video.emit('timeupdate')
    expect(events.filter((event) => event.type === 'timeupdate')).toHaveLength(
      1
    )
  })

  it('keeps the current mode when the video cannot be loaded', async () => {
    const { engine, audio, video, loadItem } = createMusicRig()
    await loadItem()
    await engine.play()
    const switching = engine.setMode('video')
    await failEveryAttempt(video)
    expect(await switching).toBe(false)
    expect(audio.pause).not.toHaveBeenCalled()
    expect(engine.getSnapshot().status).toBe('playing')
    // A video that never loaded must not stay on show over the artwork.
    expect(video.hidden).toBe(true)
  })
})

describe('music engine loading state of a mode switch', () => {
  it('flags the target mode and the switch before any media event', async () => {
    const { engine, video, loadItem } = createMusicRig()
    await loadItem()
    await engine.play()
    const switching = engine.setMode('video')
    expect(musicSessionStore.getState()).toMatchObject({
      mode: 'audio',
      pendingMode: 'video',
      isSwitching: true,
    })
    makeReady(video)
    await vi.advanceTimersByTimeAsync(150)
    await switching
    expect(musicSessionStore.getState()).toMatchObject({
      mode: 'video',
      pendingMode: undefined,
      isSwitching: false,
    })
  })

  it('reverts to the previous mode with a notice when the load fails', async () => {
    const { engine, video, loadItem } = createMusicRig()
    await loadItem()
    await engine.play()
    const switching = engine.setMode('video')
    await failEveryAttempt(video)
    await switching
    expect(musicSessionStore.getState()).toMatchObject({
      mode: 'audio',
      pendingMode: undefined,
      isSwitching: false,
      notice: 'video-failed',
    })
  })
})

describe('music engine cast target', () => {
  it('offers the audio track in audio mode and the video once it plays', async () => {
    const { engine, video, loadItem } = createMusicRig()
    await loadItem()
    expect(engine.castTarget?.()?.format).toBe('audio')

    await loadItem(videoItem({ version: 2 }))
    video.currentTime = 31
    const target = engine.castTarget?.()
    expect(target?.element).toBe(video)
    expect(target?.url).toBe('/media/music/7/video?version=2')
    expect(target?.position).toBe(31)
  })
})
