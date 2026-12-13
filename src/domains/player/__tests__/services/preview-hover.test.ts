/**
 * Unit tests for the hover and long-press intent of the card previews.
 *
 * @module domains/player/__tests__/services/preview-hover
 */
import { createHoverPreview } from '@player/services/preview'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let slot: { start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }
let current: number | undefined
let isEnabled: boolean

beforeEach(() => {
  vi.useFakeTimers()
  slot = { start: vi.fn(async () => {}), stop: vi.fn() }
  current = undefined
  isEnabled = true
  slot.start.mockImplementation(async (id: number) => {
    current = id
  })
})

afterEach(() => vi.useRealTimers())

const make = () =>
  createHoverPreview({
    slot: slot as never,
    getActiveId: () => current,
    isHoverEnabled: () => isEnabled,
  })

describe('hover intent', () => {
  it('starts only after a sustained hover of 600 ms', () => {
    const hover = make()
    hover.enter('a', 1)
    vi.advanceTimersByTime(599)
    expect(slot.start).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(slot.start).toHaveBeenCalledWith(1)
  })

  it('cancels when the pointer leaves first, with no request', () => {
    const hover = make()
    hover.enter('a', 1)
    vi.advanceTimersByTime(300)
    hover.leave('a')
    vi.advanceTimersByTime(1000)
    expect(slot.start).not.toHaveBeenCalled()
    expect(slot.stop).not.toHaveBeenCalled()
  })

  it('stops and restores when the pointer leaves the card that plays', () => {
    const hover = make()
    hover.enter('a', 1)
    vi.advanceTimersByTime(600)
    hover.leave('a')
    expect(slot.stop).toHaveBeenCalledTimes(1)
  })

  it('moving to another card replaces the preview, one at a time', () => {
    const hover = make()
    hover.enter('a', 1)
    vi.advanceTimersByTime(600)
    hover.leave('a')
    hover.enter('b', 2)
    vi.advanceTimersByTime(600)
    expect(slot.start).toHaveBeenLastCalledWith(2)
    expect(hover.getOwnedKey()).toBe('b')
    hover.leave('a')
    expect(slot.stop).toHaveBeenCalledTimes(1)
  })

  it('does not stop a preview it did not start', () => {
    const hover = make()
    hover.enter('a', 1)
    vi.advanceTimersByTime(300)
    hover.leave('a')
    current = 1
    hover.leave('a')
    expect(slot.stop).not.toHaveBeenCalled()
  })

  it('does nothing when the hover preference is off', () => {
    isEnabled = false
    const hover = make()
    hover.enter('a', 1)
    vi.advanceTimersByTime(2000)
    expect(slot.start).not.toHaveBeenCalled()
  })
})

describe('long press (touch)', () => {
  it('starts after 500 ms and keeps playing after the finger lifts', () => {
    const hover = make()
    hover.pressStart('a', 1)
    vi.advanceTimersByTime(499)
    expect(slot.start).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(slot.start).toHaveBeenCalledWith(1)
    hover.pressEnd('a')
    expect(slot.stop).not.toHaveBeenCalled()
  })

  it('a tap or a scroll cancels it', () => {
    const hover = make()
    hover.pressStart('a', 1)
    vi.advanceTimersByTime(200)
    hover.pressEnd('a')
    vi.advanceTimersByTime(1000)
    expect(slot.start).not.toHaveBeenCalled()
  })

  it('works even when the hover preference is off', () => {
    isEnabled = false
    const hover = make()
    hover.pressStart('a', 1)
    vi.advanceTimersByTime(500)
    expect(slot.start).toHaveBeenCalledWith(1)
  })

  it('reports that a long press fired, so the click can be swallowed', () => {
    const hover = make()
    hover.pressStart('a', 1)
    vi.advanceTimersByTime(500)
    expect(hover.consumeFired()).toBe(true)
    expect(hover.consumeFired()).toBe(false)
  })
})
