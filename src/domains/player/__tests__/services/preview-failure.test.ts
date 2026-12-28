/**
 * Failure handling of the preview slot: one retry, a self-clearing error
 * state, and a window that survives a wrong card duration.
 *
 * @module domains/player/__tests__/services/preview-failure
 */
import {
  clearUnavailablePreviews,
  createPreviewSlot,
  isPreviewUnavailable,
  PREVIEW_ERROR_RESET_MS,
  type PreviewState,
} from '@player/services/preview'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { createStore } from 'zustand/vanilla'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeAudio } from '@player/__tests__/helpers/audio'

let elements: FakeAudio[]
const flush = () => vi.advanceTimersByTimeAsync(0)

const setup = (configure?: (element: FakeAudio) => void) => {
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
      configure?.(element)
      elements.push(element)
      return element as unknown as HTMLAudioElement
    },
    logPlay: vi.fn(),
    controls: { play: vi.fn(), pause: vi.fn() } as never,
    playerStore,
  })
  return { slot, store }
}

beforeEach(() => {
  vi.useFakeTimers()
  elements = []
  playerStore.setState(createInitialState(), true)
  clearUnavailablePreviews()
})
afterEach(() => vi.useRealTimers())

describe('preview failures', () => {
  it('retries once with a fresh element when the audio errors', async () => {
    const { slot, store } = setup()
    await slot.start(7)
    elements[0].emit('error')
    await flush()
    expect(elements).toHaveLength(2)
    expect(store.getState().status).toBe('playing')
  })

  it('reports an error when the retry fails too', async () => {
    const { slot, store } = setup()
    await slot.start(7)
    elements[0].emit('error')
    await flush()
    elements[1].emit('error')
    expect(store.getState().status).toBe('error')
    expect(elements).toHaveLength(2)
  })

  it('retries a refused play() once, then reports an error', async () => {
    const { slot, store } = setup((element) => {
      element.play.mockRejectedValue(new Error('refused'))
    })
    await slot.start(7)
    await flush()
    expect(elements).toHaveLength(2)
    expect(store.getState().status).toBe('error')
  })

  it('remembers a track whose preview failed twice as unavailable', async () => {
    const { slot } = setup()
    await slot.start(7)
    elements[0].emit('error')
    await flush()
    expect(isPreviewUnavailable(7)).toBe(false)
    elements[1].emit('error')
    expect(isPreviewUnavailable(7)).toBe(true)
    expect(isPreviewUnavailable(8)).toBe(false)
  })

  it('does not remember a track that recovered on the retry', async () => {
    const { slot } = setup()
    await slot.start(7)
    elements[0].emit('error')
    await flush()
    expect(isPreviewUnavailable(7)).toBe(false)
  })

  it('clears the error state by itself', async () => {
    const { slot, store } = setup()
    await slot.start(7)
    elements[0].emit('error')
    await flush()
    elements[1].emit('error')
    expect(store.getState().status).toBe('error')
    await vi.advanceTimersByTimeAsync(PREVIEW_ERROR_RESET_MS)
    expect(store.getState().status).toBe('idle')
  })

  it('a new start cancels the pending error reset', async () => {
    const { slot, store } = setup()
    await slot.start(7)
    elements[0].emit('error')
    await flush()
    elements[1].emit('error')
    await slot.start(8)
    await vi.advanceTimersByTimeAsync(PREVIEW_ERROR_RESET_MS)
    expect(store.getState()).toMatchObject({ musicId: 8, status: 'playing' })
  })

  it('moves back into the track when the card duration was too long', async () => {
    const { slot } = setup()
    slot.prime(7, { audioUrl: '/media/music/7/audio', duration: 300 })
    const element = elements[0]
    expect(element.currentTime).toBe(90)
    element.duration = 60
    element.currentTime = 60
    element.emit('loadedmetadata')
    expect(element.currentTime).toBe(18)
  })

  it('moves back to the window when the file is shorter than the card says', async () => {
    const { slot } = setup()
    slot.prime(7, { audioUrl: '/media/music/7/audio', duration: 239 })
    const element = elements[0]
    element.duration = 91
    element.emit('loadedmetadata')
    // 30% of the real 91 s, not of the 239 s of the full song.
    expect(element.currentTime).toBe(27)
  })
})
