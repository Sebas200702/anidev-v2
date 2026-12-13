import { createSkipVisibility } from '@player/engines/episode/chapters'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('skip ticket visibility', () => {
  it('shows when the segment starts and hides after 5 s', () => {
    const onChange = vi.fn()
    const skip = createSkipVisibility(onChange)
    skip.enter('opening')
    expect(onChange).toHaveBeenLastCalledWith(true)
    vi.advanceTimersByTime(4999)
    expect(onChange).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1)
    expect(onChange).toHaveBeenLastCalledWith(false)
  })

  it('returns on pointer movement while still inside the segment', () => {
    const onChange = vi.fn()
    const skip = createSkipVisibility(onChange)
    skip.enter('opening')
    vi.advanceTimersByTime(5000)
    skip.pointerMoved()
    expect(onChange).toHaveBeenLastCalledWith(true)
    vi.advanceTimersByTime(5000)
    expect(onChange).toHaveBeenLastCalledWith(false)
  })

  it('ignores movement outside a segment and hides on leave', () => {
    const onChange = vi.fn()
    const skip = createSkipVisibility(onChange)
    skip.pointerMoved()
    expect(onChange).not.toHaveBeenCalled()
    skip.enter('ending')
    skip.leave()
    expect(onChange).toHaveBeenLastCalledWith(false)
    skip.pointerMoved()
    expect(onChange).toHaveBeenCalledTimes(2)
  })
})
