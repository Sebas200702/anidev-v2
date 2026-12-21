/**
 * Casting the music player: audio mode, video mode and mode switches (S5).
 *
 * @module domains/player/__tests__/cast/music-cast
 */
import { createCastController } from '@player/cast/controller'
import { withCast } from '@player/cast/engine'
import { writeMusicPrefs } from '@player/engines/audio/session'
import {
  createMusicRig,
  makeReady,
  videoItem,
} from '@player/__tests__/helpers/music-engine'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeBackend, fakeControl } from './helpers'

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

const connect = async (mode: 'audio' | 'video') => {
  if (mode === 'video') writeMusicPrefs({ mode })
  const rig = createMusicRig()
  const fake = fakeControl({ position: 30, isPlaying: true })
  const google = fakeBackend('google', async (_t, hooks) => {
    hooks.onConnected('Living room')
    return fake.control
  })
  const controller = createCastController({
    backends: [google.backend],
    getKind: () => 'music',
  })
  const engine = withCast(rig.engine, controller, () => 'https://anidev.app')
  await rig.loadItem(mode === 'video' ? videoItem() : undefined)
  controller.refresh()
  google.state.hooks?.onAvailability('unknown')
  await controller.toggle()
  await vi.advanceTimersByTimeAsync(0)
  return { ...rig, inner: rig.engine, engine, fake, controller }
}

const loads = (fake: Awaited<ReturnType<typeof connect>>['fake']) =>
  vi.mocked(fake.control.load).mock.calls.map(([media]) => media)

describe('music cast', () => {
  it('casts the audio stream with an audio content type', async () => {
    const { engine } = await connect('audio')
    expect(engine.capabilities.cast).toBe(true)
    const media = engine.castTarget?.()
    expect(media?.url).toContain('/media/music/7/audio')
    expect(media?.format).toBe('ogg')
  })

  it('casts the video in video mode with a video content type', async () => {
    const { fake, engine } = await connect('video')
    expect(engine.castTarget?.()?.url).toContain('/media/music/7/video')
    expect(fake.control.load).not.toHaveBeenCalled()
  })

  it('reloads the TV once when the mode switch changes the cast URL', async () => {
    const { inner, video, fake } = await connect('audio')
    const switching = inner.setMode('video')
    makeReady(video)
    await vi.advanceTimersByTimeAsync(300)
    await switching
    expect(loads(fake)).toHaveLength(1)
    expect(loads(fake)[0]).toMatchObject({
      contentUrl: 'https://anidev.app/media/music/7/video',
      contentType: expect.stringMatching(/^video\//),
      startAt: 30,
    })
  })

  it('reloads the TV with the audio when the video falls back', async () => {
    const { video, audio, fake } = await connect('video')
    video.error = { code: 2 }
    for (let i = 0; i < 6; i += 1) {
      video.emit('error')
      await vi.advanceTimersByTimeAsync(5000)
    }
    audio.emit('loadedmetadata')
    makeReady(audio)
    await vi.advanceTimersByTimeAsync(10)
    expect(loads(fake)).toHaveLength(1)
    expect(loads(fake)[0]).toMatchObject({
      contentUrl: 'https://anidev.app/media/music/7/audio',
      contentType: expect.stringMatching(/^audio\//),
    })
  })
})
