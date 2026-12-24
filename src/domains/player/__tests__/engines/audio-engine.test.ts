/**
 * Unit tests for the music audio engine, driven by fake media elements.
 *
 * @module domains/player/__tests__/engines/audio-engine
 */
import { createAudioEngine } from '@player/engines/audio'
import type { EngineEvent, MusicItem } from '@player/types'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeAudio, FakeContext } from '@player/__tests__/helpers/audio'

const item: MusicItem = {
  uid: 'u1',
  kind: 'music',
  resourceId: 'music:7',
  title: 'Yuusha',
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  payload: { musicId: 7, mode: 'audio' },
}

let audio: FakeAudio
let context: FakeContext

const build = () => {
  audio = new FakeAudio()
  context = new FakeContext()
  let created = 0
  return createAudioEngine({
    createAudio: () =>
      (created++ === 0
        ? audio
        : new FakeAudio()) as unknown as HTMLAudioElement,
    createContext: () => context as unknown as AudioContext,
  })
}

const loadItem = async (engine: ReturnType<typeof build>, startAt?: number) => {
  const pending = engine.load(item, {
    startAt,
    signal: new AbortController().signal,
  })
  audio.emit('loadedmetadata')
  audio.emit('canplay')
  await pending
}

beforeEach(() => {
  vi.restoreAllMocks()
})

describe('audio engine', () => {
  it('loads the track audio and seeks to startAt', async () => {
    const engine = build()
    await loadItem(engine, 42)
    expect(audio.src).toBe('/media/music/7/audio')
    expect(audio.currentTime).toBe(42)
    expect(engine.getSnapshot().status).toBe('paused')
  })

  it('rejects the load when aborted', async () => {
    const engine = build()
    const controller = new AbortController()
    const pending = engine.load(item, { signal: controller.signal })
    controller.abort()
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
  })

  it('creates the audio graph on the first play, not before', async () => {
    const engine = build()
    await loadItem(engine)
    expect(context.createMediaElementSource).not.toHaveBeenCalled()
    await engine.play()
    await engine.play()
    expect(context.resume).toHaveBeenCalled()
    expect(context.createMediaElementSource).toHaveBeenCalledTimes(1)
    expect(audio.play).toHaveBeenCalled()
  })

  it('routes volume through the gain node once the graph exists', async () => {
    const engine = build()
    await loadItem(engine)
    engine.setVolume(0.4)
    expect(audio.volume).toBe(0.4)
    await engine.play()
    expect(context.gain.value).toBe(0.4)
    engine.setVolume(0.2)
    expect(context.gain.value).toBe(0.2)
    expect(audio.volume).toBe(1)
  })

  it('starts a song with its gain although the graph did not exist', async () => {
    const engine = build()
    await loadItem(engine)
    await engine.play()
    // Songs are published at -16 LUFS, 2 dB over the target.
    expect(context.normalizer.value).toBeCloseTo(10 ** (-2 / 20))
  })

  it('ramps the gain on fadeTo', async () => {
    const engine = build()
    await loadItem(engine)
    await engine.play()
    engine.fadeTo?.(0, 2000)
    expect(context.gain.linearRampToValueAtTime).toHaveBeenCalledWith(0, 2)
  })

  it('maps element events to engine events', async () => {
    const engine = build()
    const events: EngineEvent[] = []
    engine.subscribe((event) => events.push(event))
    await loadItem(engine)
    audio.emit('timeupdate')
    audio.emit('ended')
    expect(events.map((event) => event.type)).toEqual([
      'ready',
      'timeupdate',
      'ended',
    ])
  })

  it('emits statuschange when the element plays or pauses on its own', async () => {
    const engine = build()
    const events: EngineEvent[] = []
    await loadItem(engine)
    engine.subscribe((event) => events.push(event))
    audio.emit('playing')
    audio.emit('pause')
    expect(events).toEqual([{ type: 'statuschange' }, { type: 'statuschange' }])
  })

  it('reports a fatal error and a snapshot error status for a decode error', async () => {
    const engine = build()
    const events: EngineEvent[] = []
    engine.subscribe((event) => events.push(event))
    await loadItem(engine)
    audio.error = { code: 3 }
    audio.emit('error')
    expect(events.at(-1)).toMatchObject({ type: 'error', fatal: true })
    expect(engine.getSnapshot().status).toBe('error')
  })

  it('seeks, changes rate and warms the next track', async () => {
    const engine = build()
    await loadItem(engine)
    engine.seek(30)
    engine.setRate(1.5)
    expect(audio.currentTime).toBe(30)
    expect(audio.playbackRate).toBe(1.5)
    await engine.preload?.({
      ...item,
      uid: 'u2',
      payload: { ...item.payload, musicId: 8 },
    })
  })

  it('releases the element and the context on destroy', async () => {
    const engine = build()
    await loadItem(engine)
    await engine.play()
    engine.destroy()
    expect(audio.pause).toHaveBeenCalled()
    expect(audio.remove).toHaveBeenCalled()
    expect(context.close).toHaveBeenCalled()
  })
})
