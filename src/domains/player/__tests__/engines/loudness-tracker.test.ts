/**
 * Loudness tracker: measures a track on first play and remembers its gain.
 *
 * @module domains/player/__tests__/engines/loudness-tracker
 */
import { createLoudnessTracker } from '@player/engines/audio/loudness-tracker'
import { MIN_MEASURED_SAMPLES } from '@player/utils/loudness'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const createStorage = () => {
  const map = new Map<string, string>()
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
  }
}

const BLOCK = 2048
const READS = Math.ceil(MIN_MEASURED_SAMPLES / BLOCK)

const build = (level: number) => {
  const element = { paused: false } as HTMLMediaElement
  const graph = {
    readSamples: vi.fn(() => new Float32Array(BLOCK).fill(level)),
    setNormalization: vi.fn(),
  }
  const storage = createStorage()
  const tracker = createLoudnessTracker({ graph, storage })
  return { element, graph, storage, tracker }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('loudness tracker', () => {
  it('measures a quiet track, boosts it and stores the gain', () => {
    const { element, graph, storage, tracker } = build(0.0625)
    tracker.begin(7, true)
    tracker.attach(element)
    vi.advanceTimersByTime(250 * (READS + 1))
    expect(graph.setNormalization).toHaveBeenLastCalledWith(2)
    expect(storage.getItem('anidev:player:loudness:7')).toBe('2')
  })

  it('reuses the stored gain without measuring', () => {
    const { element, graph, storage, tracker } = build(0.5)
    storage.setItem('anidev:player:loudness:7', '1.5')
    tracker.begin(7, true)
    tracker.attach(element)
    vi.advanceTimersByTime(5000)
    expect(graph.setNormalization).toHaveBeenCalledWith(1.5)
    expect(graph.readSamples).not.toHaveBeenCalled()
  })

  it('leaves the level alone when normalisation is off', () => {
    const { element, graph, tracker } = build(0.5)
    tracker.begin(7, false)
    tracker.attach(element)
    vi.advanceTimersByTime(5000)
    expect(graph.setNormalization).toHaveBeenLastCalledWith(1)
    expect(graph.readSamples).not.toHaveBeenCalled()
  })

  it('does not measure while paused and ignores gaps of silence', () => {
    const { element, graph, tracker } = build(0.001)
    tracker.begin(7, true)
    tracker.attach(element)
    ;(element as { paused: boolean }).paused = true
    vi.advanceTimersByTime(1000)
    expect(graph.readSamples).not.toHaveBeenCalled()
    ;(element as { paused: boolean }).paused = false
    vi.advanceTimersByTime(250 * (READS + 5))
    const gains = graph.setNormalization.mock.calls.map(([gain]) => gain)
    expect(gains.every((gain) => gain === 1)).toBe(true)
  })
})
