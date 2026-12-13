/**
 * Unit tests for the transient preview slot.
 *
 * @module domains/player/__tests__/services/preview-slot
 */
import { createPreviewSlot } from '@player/services/preview'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { createStore } from 'zustand/vanilla'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeAudio } from '../helpers/audio'
import type { PreviewState } from '@player/services/preview'

let audio: FakeAudio
let controls: {
  play: ReturnType<typeof vi.fn>
  pause: ReturnType<typeof vi.fn>
}
let logPlay: ReturnType<typeof vi.fn>
let fetchUrl: ReturnType<typeof vi.fn>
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
    fetchUrl: fetchUrl as never,
    logPlay: logPlay as never,
    controls: controls as never,
    playerStore,
  })
  return { slot, store }
}

beforeEach(() => {
  audio = new FakeAudio()
  controls = { play: vi.fn(), pause: vi.fn() }
  logPlay = vi.fn()
  fetchUrl = vi.fn(async () => 'https://cdn.example/p.m4a')
  playerStore.setState(createInitialState(), true)
})

const playMain = () =>
  playerStore.setState((state) => ({
    playback: { ...state.playback, status: 'playing' },
  }))

describe('preview slot', () => {
  it('plays the preview and pauses the main player while it runs', async () => {
    playMain()
    const { slot, store } = setup()
    await slot.start(7)
    expect(audio.src).toBe('https://cdn.example/p.m4a')
    expect(store.getState()).toMatchObject({ musicId: 7, status: 'playing' })
    expect(controls.pause).toHaveBeenCalledTimes(1)
    expect(logPlay).toHaveBeenCalledWith(7)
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

  it('falls back to the track audio when there is no preview', async () => {
    fetchUrl.mockResolvedValueOnce(undefined)
    playMain()
    const { slot, store } = setup()
    await slot.start(7)
    expect(audio.src).toBe('/media/music/7/audio')
    expect(store.getState()).toMatchObject({ musicId: 7, status: 'playing' })
    expect(controls.pause).toHaveBeenCalledTimes(1)
  })

  it('seeks the fallback to 30% once the duration is known and plays 30 s', async () => {
    fetchUrl.mockResolvedValueOnce(undefined)
    const { slot, store } = setup()
    await slot.start(7)
    audio.duration = 200
    audio.emit('loadedmetadata')
    expect(audio.currentTime).toBe(60)
    audio.currentTime = 72
    audio.emit('timeupdate')
    expect(store.getState()).toMatchObject({ position: 12, duration: 30 })
    audio.currentTime = 90
    audio.emit('timeupdate')
    expect(store.getState().status).toBe('idle')
  })

  it('shows the ring only after the fallback audio starts', async () => {
    fetchUrl.mockResolvedValueOnce(undefined)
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

  it('marks a track as unavailable when neither source plays', async () => {
    fetchUrl.mockResolvedValueOnce(undefined)
    audio.play.mockRejectedValueOnce(new Error('404'))
    const { slot, store } = setup()
    await slot.start(7)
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
    await slot.start(8)
    first.emit('error')
    first.emit('ended')
    expect(store.getState()).toMatchObject({ musicId: 8, status: 'playing' })
  })

  it('stays silent when autoplay is blocked', async () => {
    audio.play.mockRejectedValueOnce(
      new DOMException('blocked', 'NotAllowedError')
    )
    const { slot, store } = setup()
    await slot.start(7)
    expect(store.getState().status).toBe('idle')
  })

  it('shows an error when playback is refused and still resumes the queue', async () => {
    playMain()
    audio.play.mockRejectedValueOnce(new Error('blocked'))
    const { slot, store } = setup()
    await slot.start(7)
    await flush()
    expect(store.getState().status).toBe('error')
    expect(controls.pause).not.toHaveBeenCalled()
  })
})
