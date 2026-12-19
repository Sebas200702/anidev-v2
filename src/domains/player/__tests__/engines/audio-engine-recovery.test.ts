/**
 * Network errors reload the element at the same position before going fatal.
 *
 * @module domains/player/__tests__/engines/audio-engine-recovery
 */
import { createAudioEngine } from '@player/engines/audio'
import type { EngineEvent, MusicItem } from '@player/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeAudio, FakeContext } from '@player/__tests__/helpers/audio'

const item = (musicId: number): MusicItem => ({
  uid: `u${musicId}`,
  kind: 'music',
  resourceId: `music:${musicId}`,
  title: 'Yuusha',
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  payload: { musicId, mode: 'audio' },
})

let audio: FakeAudio
let events: EngineEvent[]
let engine: ReturnType<typeof createAudioEngine>

const fail = (code: number) => {
  audio.error = { code }
  audio.emit('error')
}
const fatals = () => events.filter((e) => e.type === 'error' && e.fatal).length

beforeEach(async () => {
  vi.useFakeTimers()
  audio = new FakeAudio()
  engine = createAudioEngine({
    createAudio: () => audio as unknown as HTMLAudioElement,
    createContext: () => new FakeContext() as unknown as AudioContext,
  })
  events = []
  engine.subscribe((e) => events.push(e))
  const loading = engine.load(item(7), {
    signal: new AbortController().signal,
  })
  audio.emit('canplay')
  audio.emit('loadeddata')
  await loading.catch(() => {})
  audio.load.mockClear()
  audio.src = '/media/music/7/audio'
  audio.currentTime = 42
  audio.paused = false
})

afterEach(() => vi.useRealTimers())

describe('audio network recovery', () => {
  it('reloads at the same position and resumes after a network error', async () => {
    fail(2)
    expect(audio.load).not.toHaveBeenCalled()
    audio.currentTime = 0
    await vi.advanceTimersByTimeAsync(1000)
    expect(audio.load).toHaveBeenCalledTimes(1)
    expect(audio.currentTime).toBe(42)
    expect(audio.play).toHaveBeenCalled()
    expect(fatals()).toBe(0)
  })

  it('does not resume a paused element', async () => {
    audio.paused = true
    audio.play.mockClear()
    fail(4)
    await vi.advanceTimersByTimeAsync(1000)
    expect(audio.load).toHaveBeenCalledTimes(1)
    expect(audio.play).not.toHaveBeenCalled()
  })

  it('goes fatal only after three failed retries, with backoff', async () => {
    fail(2)
    await vi.advanceTimersByTimeAsync(1000)
    fail(2)
    await vi.advanceTimersByTimeAsync(1999)
    expect(audio.load).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)
    fail(4)
    await vi.advanceTimersByTimeAsync(4000)
    expect(audio.load).toHaveBeenCalledTimes(3)
    expect(fatals()).toBe(0)
    fail(2)
    expect(fatals()).toBe(1)
  })

  it('goes fatal at once for errors that retrying cannot fix', () => {
    fail(3)
    expect(fatals()).toBe(1)
    expect(audio.load).not.toHaveBeenCalled()
  })

  it('resets the counter after playback progresses', async () => {
    for (let round = 0; round < 3; round++) {
      fail(2)
      await vi.advanceTimersByTimeAsync(4000)
      audio.currentTime += 5
      audio.emit('timeupdate')
    }
    fail(2)
    expect(fatals()).toBe(0)
    await vi.advanceTimersByTimeAsync(1000)
    expect(audio.load).toHaveBeenCalledTimes(4)
  })

  it('drops a pending retry when a new source loads', async () => {
    fail(2)
    const loading = engine.load(item(8), {
      signal: new AbortController().signal,
    })
    audio.emit('canplay')
    audio.emit('loadeddata')
    await loading.catch(() => {})
    audio.load.mockClear()
    await vi.advanceTimersByTimeAsync(10_000)
    expect(audio.load).not.toHaveBeenCalled()
  })

  it('drops a pending retry on destroy', async () => {
    fail(2)
    engine.destroy()
    audio.load.mockClear()
    await vi.advanceTimersByTimeAsync(10_000)
    expect(audio.load).not.toHaveBeenCalled()
  })

  it('nudges a long stall once', async () => {
    const writes: number[] = []
    let time = 42
    Object.defineProperty(audio, 'currentTime', {
      get: () => time,
      set: (v: number) => {
        writes.push(v)
        time = v
      },
    })
    audio.emit('waiting')
    await vi.advanceTimersByTimeAsync(7999)
    expect(writes).toEqual([])
    await vi.advanceTimersByTimeAsync(1)
    expect(writes).toEqual([42])
    await vi.advanceTimersByTimeAsync(30_000)
    expect(writes).toEqual([42])
  })

  it('cancels the nudge when playback resumes', async () => {
    const spy = vi.fn()
    Object.defineProperty(audio, 'currentTime', { get: () => 1, set: spy })
    audio.emit('waiting')
    audio.emit('playing')
    await vi.advanceTimersByTimeAsync(20_000)
    expect(spy).not.toHaveBeenCalled()
  })
})
