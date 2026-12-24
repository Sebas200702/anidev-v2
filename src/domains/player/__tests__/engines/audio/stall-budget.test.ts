/**
 * @module domains/player/__tests__/engines/audio/stall-budget
 */
import { createRecovery } from '@player/engines/audio/recovery'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const setup = () => {
  const element = Object.assign(new EventTarget(), {
    paused: false,
    currentTime: 0,
    error: null,
    src: 'x',
  }) as unknown as HTMLMediaElement
  const onFatal = vi.fn()
  createRecovery(element, { isLive: () => true, onFatal, stallGiveUpMs: 12000 })
  /** Stops for `stopped` ms, then plays for `played` ms. */
  const stutter = (stopped: number, played: number) => {
    element.dispatchEvent(new Event('waiting'))
    vi.advanceTimersByTime(stopped)
    element.currentTime += 0.3
    element.dispatchEvent(new Event('timeupdate'))
    vi.advanceTimersByTime(played)
  }
  return { element, onFatal, stutter }
}

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

describe('a video slower than its own playback', () => {
  it('is given up on when its short stops add up', () => {
    const { onFatal, stutter } = setup()
    stutter(5000, 500)
    stutter(5000, 500)
    expect(onFatal).not.toHaveBeenCalled()
    stutter(3000, 500)
    expect(onFatal).toHaveBeenCalledTimes(1)
  })

  it('is given up on in one long stop, whatever the nudge reports', () => {
    const { element, onFatal } = setup()
    element.dispatchEvent(new Event('waiting'))
    vi.advanceTimersByTime(8000)
    element.dispatchEvent(new Event('timeupdate'))
    vi.advanceTimersByTime(4000)
    expect(onFatal).toHaveBeenCalledTimes(1)
  })

  it('is kept when it only stops now and then', () => {
    const { onFatal, stutter } = setup()
    for (let count = 0; count < 5; count++) stutter(5000, 60_000)
    expect(onFatal).not.toHaveBeenCalled()
  })
})
