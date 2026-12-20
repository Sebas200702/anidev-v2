/**
 * The music session says when the audible element is buffering.
 *
 * @module domains/player/__tests__/engines/audio/buffering-state
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { musicSessionStore } from '@player/engines/audio/session'
import {
  createMusicRig,
  makeReady,
  videoItem,
} from '@player/__tests__/helpers/music-engine'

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

const buffering = () => musicSessionStore.getState().isBuffering

describe('music buffering state', () => {
  it('is on during a slow initial video load and off once it can play', async () => {
    const { engine, video } = createMusicRig()
    const loading = engine.load(videoItem(), {
      signal: new AbortController().signal,
    })
    expect(buffering()).toBe(true)
    makeReady(video)
    await loading
    expect(buffering()).toBe(false)
  })

  it('turns on at waiting and off at playing', async () => {
    const { engine, audio, loadItem } = createMusicRig()
    await loadItem()
    await engine.play()
    audio.emit('waiting')
    expect(buffering()).toBe(true)
    audio.emit('playing')
    expect(buffering()).toBe(false)
  })

  it('turns off when the viewer pauses or the element fails', async () => {
    const { engine, audio, loadItem } = createMusicRig()
    await loadItem()
    await engine.play()
    audio.emit('waiting')
    audio.emit('pause')
    expect(buffering()).toBe(false)
    audio.emit('seeking')
    expect(buffering()).toBe(true)
    audio.emit('seeked')
    expect(buffering()).toBe(false)
    audio.emit('stalled')
    expect(buffering()).toBe(true)
    audio.emit('error')
    expect(buffering()).toBe(false)
  })
})
