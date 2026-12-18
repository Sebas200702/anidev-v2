/**
 * Unit tests for the startup stall watch.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createStartupStallWatch,
  STARTUP_STALL_TIMEOUT_MS,
} from '@player/engines/episode/failover/stall'

describe('createStartupStallWatch', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('fires when nothing loads within the timeout', () => {
    const onStall = vi.fn()
    createStartupStallWatch(onStall)
    vi.advanceTimersByTime(STARTUP_STALL_TIMEOUT_MS)
    expect(onStall).toHaveBeenCalledTimes(1)
  })

  it('never fires once the media loaded (mid-play buffering is not a failure)', () => {
    const onStall = vi.fn()
    const watch = createStartupStallWatch(onStall)
    vi.advanceTimersByTime(STARTUP_STALL_TIMEOUT_MS - 1)
    watch.markLoaded()
    vi.advanceTimersByTime(STARTUP_STALL_TIMEOUT_MS * 4)
    expect(onStall).not.toHaveBeenCalled()
  })

  it('never fires after dispose', () => {
    const onStall = vi.fn()
    createStartupStallWatch(onStall).dispose()
    vi.advanceTimersByTime(STARTUP_STALL_TIMEOUT_MS * 2)
    expect(onStall).not.toHaveBeenCalled()
  })
})
