/**
 * Mode switch, version and resolution changes of the music engine.
 *
 * @module domains/player/__tests__/engines/audio-engine-modes
 */
import { createAudioEngine } from '@player/engines/audio'
import type { EngineEvent, MusicItem } from '@player/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeAudio, FakeContext } from '../helpers/audio'

const item: MusicItem = {
  uid: 'u1',
  kind: 'music',
  resourceId: 'music:7',
  title: 'Yuusha',
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  payload: { musicId: 7, mode: 'audio' },
}

let audio: FakeAudio
let video: FakeAudio
let context: FakeContext

const build = () => {
  audio = new FakeAudio()
  video = new FakeAudio()
  context = new FakeContext()
  return createAudioEngine({
    createAudio: () => audio as unknown as HTMLAudioElement,
    createVideo: () => video as unknown as HTMLVideoElement,
    createContext: () => context as unknown as AudioContext,
  })
}

const ready = (element: FakeAudio) => {
  element.emit('loadedmetadata')
  element.emit('canplay')
}

const loadItem = async (
  engine: ReturnType<typeof build>,
  target: MusicItem = item
) => {
  const pending = engine.load(target, { signal: new AbortController().signal })
  ready(target.payload.mode === 'video' ? video : audio)
  await pending
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('music engine modes', () => {
  it('loads a video-mode item into the video element', async () => {
    const engine = build()
    await loadItem(engine, {
      ...item,
      payload: {
        ...item.payload,
        mode: 'video',
        version: 2,
        resolution: '720p',
      },
    })
    expect(video.src).toBe('/media/music/7/video?version=2&resolution=720p')
    expect(audio.src).toBe('')
  })

  it('moves the position to the video and starts it only after canplay', async () => {
    const engine = build()
    await loadItem(engine)
    await engine.play()
    audio.currentTime = 42

    const switching = engine.setMode('video')
    expect(video.src).toBe('/media/music/7/video')
    expect(video.play).not.toHaveBeenCalled()
    expect(audio.pause).not.toHaveBeenCalled()

    ready(video)
    await vi.advanceTimersByTimeAsync(0)
    expect(video.currentTime).toBe(42)
    expect(video.play).toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(150)
    expect(await switching).toBe(true)
    expect(audio.pause).toHaveBeenCalled()
  })

  it('crossfades the two channels over 150 ms', async () => {
    const engine = build()
    await loadItem(engine)
    await engine.play()
    const switching = engine.setMode('video')
    ready(video)
    await vi.advanceTimersByTimeAsync(150)
    await switching
    expect(context.channel(0).linearRampToValueAtTime).toHaveBeenCalledWith(
      0,
      0.15
    )
    expect(context.channel(1).linearRampToValueAtTime).toHaveBeenCalledWith(
      1,
      0.15
    )
  })

  it('switches while paused without starting playback', async () => {
    const engine = build()
    await loadItem(engine)
    audio.currentTime = 12
    const switching = engine.setMode('video')
    ready(video)
    expect(await switching).toBe(true)
    expect(video.currentTime).toBe(12)
    expect(video.play).not.toHaveBeenCalled()
    expect(engine.getSnapshot().position).toBe(12)
  })

  it('reports only the active element after a switch', async () => {
    const engine = build()
    await loadItem(engine)
    const events: EngineEvent[] = []
    const switching = engine.setMode('video')
    ready(video)
    await switching
    engine.subscribe((event) => events.push(event))
    audio.emit('timeupdate')
    video.emit('timeupdate')
    expect(events.filter((event) => event.type === 'timeupdate')).toHaveLength(
      1
    )
  })

  it('keeps the current mode when the video cannot be loaded', async () => {
    const engine = build()
    await loadItem(engine)
    await engine.play()
    const switching = engine.setMode('video')
    video.emit('error')
    expect(await switching).toBe(false)
    expect(audio.pause).not.toHaveBeenCalled()
    expect(engine.getSnapshot().status).toBe('playing')
  })

  it('changes the resolution on the same element and keeps playing from the same second', async () => {
    const engine = build()
    await loadItem(engine, {
      ...item,
      payload: { ...item.payload, mode: 'video' },
    })
    await engine.play()
    video.currentTime = 30
    const switching = engine.setResolution('1080p')
    expect(video.src).toBe('/media/music/7/video?resolution=1080p')
    ready(video)
    await vi.advanceTimersByTimeAsync(0)
    expect(await switching).toBe(true)
    expect(video.currentTime).toBe(30)
    expect(video.play).toHaveBeenCalledTimes(2)
  })

  it('changes the version in both modes', async () => {
    const engine = build()
    await loadItem(engine)
    audio.currentTime = 9
    const switching = engine.setVersion(2)
    expect(audio.src).toBe('/media/music/7/audio?version=2')
    ready(audio)
    await switching
    expect(audio.currentTime).toBe(9)
  })
})
