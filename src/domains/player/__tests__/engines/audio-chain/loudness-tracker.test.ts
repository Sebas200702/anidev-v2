/**
 * Loudness tracker: measures what plays and moves its gain.
 *
 * @module domains/player/__tests__/engines/audio-chain/loudness-tracker
 */
import { createLoudnessTracker } from '@player/engines/audio-chain/loudness-tracker'
import { type NormalizedKind, readLevel } from '@player/utils/loudness'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createStorage } from '@player/__tests__/helpers/storage'

const SECOND = 1000

const build = (kind: NormalizedKind, lufs: number) => {
  const element = { paused: false, muted: false }
  const state = { lufs, isEnabled: true }
  const setGain = vi.fn()
  const readPower = vi.fn(() => 10 ** ((state.lufs + 0.691) / 10))
  const storage = createStorage()
  const tracker = createLoudnessTracker({
    kind,
    readPower,
    setGain,
    isEnabled: () => state.isEnabled,
    storage,
  })
  const play = (id: number, seconds: number) => {
    tracker.begin(id)
    tracker.attach(element as HTMLMediaElement)
    vi.advanceTimersByTime(seconds * SECOND)
  }
  const gains = () =>
    setGain.mock.calls.map(([gain]) => 20 * Math.log10(gain as number))
  return { element, state, readPower, storage, tracker, play, gains }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('loudness tracker', () => {
  it('brings a loud and a quiet film to the same level', () => {
    const [loud, quiet] = [build('anime', -15), build('anime', -25)]
    loud.play(1, 600)
    quiet.play(2, 600)
    expect(-15 + (loud.gains().at(-1) ?? 0)).toBeCloseTo(-18, 0)
    expect(-25 + (quiet.gains().at(-1) ?? 0)).toBeCloseTo(-18, 0)
  })

  it('never jumps while something plays', () => {
    const { play, gains } = build('anime', -5)
    play(1, 120)
    const steps = gains().map(
      (gain, index, all) => gain - (all[index - 1] ?? gain)
    )
    expect(Math.max(...steps.map(Math.abs))).toBeLessThanOrEqual(0.51)
  })

  it('does not raise a song because of its quiet intro', () => {
    const { play, gains } = build('music', -35)
    play(7, 19)
    expect(gains().at(-1)).toBeLessThan(0)
  })

  it('keeps the gain of a settled song on later plays, with no measuring', () => {
    const { play, readPower, gains, tracker } = build('music', -16)
    play(7, 300)
    tracker.stop()
    readPower.mockClear()
    const settled = gains().at(-1)
    play(7, 60)
    expect(readPower).not.toHaveBeenCalled()
    expect(gains().at(-1)).toBeCloseTo(settled ?? 0, 1)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('starts the next episode at the level of the anime', () => {
    const { play, gains, storage, tracker } = build('anime', -25)
    play(5114, 1200)
    tracker.stop()
    expect(readLevel(storage, 'anime:5114')?.lufs).toBeCloseTo(-25, 0)
    tracker.begin(5114)
    expect(gains().at(-1)).toBeGreaterThan(6)
  })

  it('leaves the level alone while the preference is off', () => {
    const { state, play, gains, readPower } = build('music', -5)
    state.isEnabled = false
    play(7, 30)
    expect(gains().at(-1)).toBe(0)
    expect(readPower).not.toHaveBeenCalled()
    state.isEnabled = true
    vi.advanceTimersByTime(SECOND)
    expect(gains().at(-1)).toBeLessThan(-1)
  })

  it('does not measure while paused or muted', () => {
    const { element, play, readPower } = build('anime', -20)
    element.paused = true
    play(1, 5)
    element.paused = false
    element.muted = true
    vi.advanceTimersByTime(5 * SECOND)
    expect(readPower).not.toHaveBeenCalled()
  })
})
