/**
 * @module domains/player/__tests__/components/hold-fast
 */
import { createHoldFast } from '@player/components/EpisodeOverlay/hold-fast'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const setup = (isEnabled = true) => {
  const setRate = vi.fn()
  const hold = createHoldFast({
    isEnabled: () => isEnabled,
    getRate: () => 1.25,
    setRate,
    holdMs: 500,
  })
  return { hold, setRate }
}

describe('hold to play at 2×', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('plays at 2× once held, and goes back to the speed it had on release', () => {
    const { hold, setRate } = setup()
    hold.press()
    vi.advanceTimersByTime(499)
    expect(setRate).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(setRate).toHaveBeenLastCalledWith(2)
    hold.release()
    expect(setRate).toHaveBeenLastCalledWith(1.25)
  })

  it('leaves a short press alone, so the click still plays or pauses', () => {
    const { hold, setRate } = setup()
    hold.press()
    vi.advanceTimersByTime(200)
    hold.release()
    vi.advanceTimersByTime(1000)
    expect(setRate).not.toHaveBeenCalled()
    expect(hold.takeClick()).toBe(false)
  })

  it('swallows the click that ends a hold, once', () => {
    const { hold } = setup()
    hold.press()
    vi.advanceTimersByTime(600)
    hold.release()
    expect(hold.takeClick()).toBe(true)
    expect(hold.takeClick()).toBe(false)
  })

  it('does nothing when the preference is off', () => {
    const { hold, setRate } = setup(false)
    hold.press()
    vi.advanceTimersByTime(1000)
    hold.release()
    expect(setRate).not.toHaveBeenCalled()
  })
})
