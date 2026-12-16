/**
 * Unit tests for the dock handoff: no mini-player while a click is on its way
 * to the player page.
 *
 * @module domains/player/__tests__/utils/dock-handoff
 */
import {
  beginDockHandoff,
  endDockHandoff,
  isDockHandoffPending,
  onDockHandoffEnd,
} from '@player/utils/dock-handoff'
import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => {
  endDockHandoff()
  vi.useRealTimers()
})

describe('dock handoff', () => {
  it('is pending from the click until the player page arrives', () => {
    expect(isDockHandoffPending()).toBe(false)
    beginDockHandoff()
    expect(isDockHandoffPending()).toBe(true)
    endDockHandoff()
    expect(isDockHandoffPending()).toBe(false)
  })

  it('gives up after a while so a failed navigation still shows the mini-player', () => {
    vi.useFakeTimers()
    const listener = vi.fn()
    const stop = onDockHandoffEnd(listener)
    beginDockHandoff()
    vi.advanceTimersByTime(10_000)
    expect(isDockHandoffPending()).toBe(false)
    expect(listener).toHaveBeenCalledTimes(1)
    stop()
  })

  it('tells its listeners once when it ends', () => {
    const listener = vi.fn()
    const stop = onDockHandoffEnd(listener)
    beginDockHandoff()
    endDockHandoff()
    endDockHandoff()
    expect(listener).toHaveBeenCalledTimes(1)
    stop()
  })
})
