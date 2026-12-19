/**
 * Unit tests for the transient preview slot.
 *
 * @module domains/player/__tests__/services/preview-slot
 */
import {
  createPreviewSlot,
  clearUnavailablePreviews,
  isPreviewUnavailable,
} from '@player/services/preview'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { createStore } from 'zustand/vanilla'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeAudio } from '@player/__tests__/helpers/audio'
import type { PreviewState } from '@player/services/preview'

let audio: FakeAudio
let controls: {
  play: ReturnType<typeof vi.fn>
  pause: ReturnType<typeof vi.fn>
}
let logPlay: ReturnType<typeof vi.fn>
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

const setup = () => {
  const store = createStore<PreviewState>()(() => ({
    status: 'idle',
    position: 0,
    duration: 0,
  }))
  const slot = createPreviewSlot({
    store,
    createAudio: () => audio as unknown as HTMLAudioElement,
    logPlay: logPlay as never,
    controls: controls as never,
    playerStore,
  })
  return { slot, store }
}

beforeEach(() => {
  clearUnavailablePreviews()
  audio = new FakeAudio()
  controls = { play: vi.fn(), pause: vi.fn() }
  logPlay = vi.fn()
  audio.readyState = 1
  playerStore.setState(createInitialState(), true)
})

const playMain = () =>
  playerStore.setState((state) => ({
    playback: { ...state.playback, status: 'playing' },
  }))

describe('preview slot sound', () => {
  it('sends the preview through the chain once it plays', async () => {
    const chain = { route: vi.fn(async () => undefined) }
    const store = createStore<PreviewState>()(() => ({
      status: 'idle',
      position: 0,
      duration: 0,
    }))
    const slot = createPreviewSlot({
      store,
      createAudio: () => audio as unknown as HTMLAudioElement,
      logPlay: logPlay as never,
      controls: controls as never,
      playerStore,
      chain: chain as never,
    })
    await slot.start(7)
    expect(chain.route).toHaveBeenCalledWith(audio, 'music')
  })
})

describe('preview slot', () => {
  it('plays the preview and pauses the main player while it runs', async () => {
    playMain()
    const { slot, store } = setup()
    await slot.start(7)
    expect(store.getState()).toMatchObject({ musicId: 7, status: 'playing' })
    expect(controls.pause).toHaveBeenCalledTimes(1)
    expect(logPlay).toHaveBeenCalledWith(7)
  })

  it('steps aside when the viewer starts the main player while it loads', async () => {
    let release: () => void = () => {}
    audio.play = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          release = resolve
        })
    )
    const { slot, store } = setup()
    const started = slot.start(7)
    await flush()
    playMain()
    release()
    await started
    expect(controls.pause).not.toHaveBeenCalled()
    expect(store.getState().status).toBe('idle')
    expect(audio.pause).toHaveBeenCalled()
  })

  it('reports an error when the primed audio already failed before the start', async () => {
    audio.readyState = 0
    audio.error = { code: 4 }
    const { slot, store } = setup()
    slot.prime(7)
    await slot.start(7)
    expect(store.getState().status).toBe('error')
    expect(audio.play).not.toHaveBeenCalled()
  })

  it('does not touch a main player that is not playing', async () => {
    const { slot } = setup()
    await slot.start(7)
    slot.stop()
    expect(controls.pause).not.toHaveBeenCalled()
    expect(controls.play).not.toHaveBeenCalled()
  })

  it('resumes the main player when the preview ends', async () => {
    playMain()
    const { slot, store } = setup()
    await slot.start(7)
    audio.emit('ended')
    expect(controls.play).toHaveBeenCalledTimes(1)
    expect(store.getState().status).toBe('idle')
  })

  it('resumes the main player when the viewer stops it', async () => {
    playMain()
    const { slot } = setup()
    await slot.start(7)
    slot.stop()
    expect(controls.play).toHaveBeenCalledTimes(1)
    expect(audio.pause).toHaveBeenCalled()
  })

  it('reports progress and ends at 30 seconds', async () => {
    const { slot, store } = setup()
    await slot.start(7)
    audio.currentTime = 12
    audio.duration = 30
    audio.emit('timeupdate')
    expect(store.getState()).toMatchObject({ position: 12, duration: 30 })
    audio.currentTime = 30
    audio.emit('timeupdate')
    expect(store.getState().status).toBe('idle')
  })

  it("plays the track's own audio, from the card or derived from the id", async () => {
    const { slot } = setup()
    await slot.start(7)
    expect(audio.src).toBe('/media/music/7/audio')
    expect(audio.preload).toBe('metadata')
    audio = new FakeAudio()
    audio.readyState = 1
    await slot.start(8, { audioUrl: '/media/music/8/audio?x=1' })
    expect(audio.src).toBe('/media/music/8/audio?x=1')
  })

  it('never calls an external service to start', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const { slot } = setup()
    await slot.start(7)
    expect(fetchSpy).not.toHaveBeenCalled()
    fetchSpy.mockRestore()
  })

  it('seeks to 30% of a long track before playing and plays 30 s', async () => {
    audio.duration = 200
    const { slot, store } = setup()
    await slot.start(7)
    expect(audio.currentTime).toBe(60)
    audio.currentTime = 72
    audio.emit('timeupdate')
    expect(store.getState()).toMatchObject({ position: 12, duration: 30 })
    audio.currentTime = 90
    audio.emit('timeupdate')
    expect(store.getState().status).toBe('idle')
  })

  it('starts a short track from the beginning', async () => {
    audio.duration = 35
    const { slot } = setup()
    await slot.start(7)
    expect(audio.currentTime).toBe(0)
  })

  it('uses the card duration while the audio does not report one', async () => {
    const { slot } = setup()
    await slot.start(7, { duration: 100 })
    expect(audio.currentTime).toBe(30)
  })

  it('calls play() synchronously, before any await', () => {
    audio.readyState = 0
    const { slot, store } = setup()
    void slot.start(7)
    expect(audio.play).toHaveBeenCalledTimes(1)
    expect(store.getState().status).toBe('loading')
  })

  it('seeks to the window once the metadata arrives after play', async () => {
    audio.readyState = 0
    const { slot, store } = setup()
    const started = slot.start(7)
    audio.duration = 200
    audio.emit('loadedmetadata')
    await started
    expect(audio.currentTime).toBe(60)
    expect(store.getState().status).toBe('playing')
  })

  it('primes without playing and parks the element at the window', () => {
    const { slot } = setup()
    slot.prime(7, { duration: 100 })
    expect(audio.play).not.toHaveBeenCalled()
    expect(audio.currentTime).toBe(30)
    expect(audio.preload).toBe('metadata')
  })

  it('moves a primed element to the window when its metadata loads', () => {
    audio.readyState = 0
    const { slot } = setup()
    slot.prime(7)
    audio.duration = 200
    audio.emit('loadedmetadata')
    expect(audio.currentTime).toBe(60)
    expect(audio.play).not.toHaveBeenCalled()
  })

  it('dismiss ends the preview without resuming the main player', async () => {
    playMain()
    const { slot, store } = setup()
    await slot.start(7)
    slot.dismiss()
    expect(store.getState().status).toBe('idle')
    expect(controls.play).not.toHaveBeenCalled()
    expect(audio.pause).toHaveBeenCalled()
  })

  it('uses the element buffered by prime, without creating another', async () => {
    const created: FakeAudio[] = []
    const store = createStore<PreviewState>()(() => ({
      status: 'idle',
      position: 0,
      duration: 0,
    }))
    const slot = createPreviewSlot({
      store,
      createAudio: () => {
        const element = new FakeAudio()
        element.readyState = 1
        created.push(element)
        return element as unknown as HTMLAudioElement
      },
      logPlay: logPlay as never,
      controls: controls as never,
      playerStore,
    })
    slot.prime(7)
    expect(created).toHaveLength(1)
    expect(created[0].src).toBe('/media/music/7/audio')
    expect(created[0].preload).toBe('metadata')
    expect(created[0].play).not.toHaveBeenCalled()
    await slot.start(7)
    expect(created).toHaveLength(1)
    expect(created[0].play).toHaveBeenCalledTimes(1)
  })

  it('shows the ring only after the audio starts', async () => {
    let release = () => {}
    audio.play.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          release = resolve
        })
    )
    const { slot, store } = setup()
    const started = slot.start(7)
    await flush()
    expect(store.getState().status).toBe('loading')
    release()
    await started
    expect(store.getState().status).toBe('playing')
  })

  it('shows an error when the audio fails to load', async () => {
    audio.readyState = 0
    const { slot, store } = setup()
    await slot.start(7)
    audio.emit('error')
    await flush()
    audio.emit('error')
    expect(store.getState().status).toBe('error')
  })

  it('leaves the main player alone when the viewer starts it again', async () => {
    playMain()
    const { slot, store } = setup()
    await slot.start(7)
    playerStore.setState((state) => ({
      playback: { ...state.playback, status: 'paused' },
    }))
    playMain()
    expect(store.getState().status).toBe('idle')
    expect(controls.play).not.toHaveBeenCalled()
  })

  it('starting another preview replaces the first without resuming the queue', async () => {
    playMain()
    const { slot, store } = setup()
    await slot.start(7)
    await slot.start(8)
    expect(store.getState()).toMatchObject({ musicId: 8, status: 'playing' })
    expect(controls.pause).toHaveBeenCalledTimes(1)
    expect(controls.play).not.toHaveBeenCalled()
    slot.stop()
    expect(controls.play).toHaveBeenCalledTimes(1)
  })

  it('ignores late events of a replaced preview element', async () => {
    const { slot, store } = setup()
    const first = audio
    await slot.start(7)
    audio = new FakeAudio()
    audio.readyState = 1
    await slot.start(8)
    first.emit('error')
    first.emit('ended')
    expect(store.getState()).toMatchObject({ musicId: 8, status: 'playing' })
  })

  it('shows the error without retrying when autoplay is blocked', async () => {
    audio.play.mockRejectedValueOnce(
      new DOMException('blocked', 'NotAllowedError')
    )
    const { slot, store } = setup()
    await slot.start(7)
    expect(store.getState().status).toBe('error')
    expect(isPreviewUnavailable(7)).toBe(false)
  })

  it('shows an error when playback is refused and still resumes the queue', async () => {
    playMain()
    audio.play.mockRejectedValue(new Error('blocked'))
    const { slot, store } = setup()
    await slot.start(7)
    await flush()
    expect(store.getState().status).toBe('error')
    expect(controls.pause).not.toHaveBeenCalled()
  })
})
