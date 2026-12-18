/**
 * Unit tests for fatal-error classification and the startup stall watch.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createStartupStallWatch,
  isFatalPlaybackError,
  STARTUP_STALL_TIMEOUT_MS,
} from '@player/engines/episode/failover/stall'
import { createFakePage } from '../../helpers/page-lifecycle'

describe('isFatalPlaybackError', () => {
  it('treats hls.js non-fatal errors as recoverable', () => {
    expect(isFatalPlaybackError({ fatal: false })).toBe(false)
  })

  it('treats hls.js fatal network errors as failures', () => {
    expect(isFatalPlaybackError({ fatal: true, type: 'networkError' })).toBe(
      true
    )
  })

  it('treats MEDIA_ERR_NETWORK and MEDIA_ERR_SRC_NOT_SUPPORTED as failures', () => {
    expect(isFatalPlaybackError({ code: 2 })).toBe(true)
    expect(isFatalPlaybackError({ code: 4 })).toBe(true)
  })

  it('ignores a missing error', () => {
    expect(isFatalPlaybackError(null)).toBe(false)
  })
})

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

describe('createStartupStallWatch while the tab is hidden', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('never fires while the tab stays hidden', () => {
    const page = createFakePage('visible')
    const onStall = vi.fn()
    createStartupStallWatch(onStall, STARTUP_STALL_TIMEOUT_MS, {
      env: page.env,
    })
    vi.advanceTimersByTime(STARTUP_STALL_TIMEOUT_MS - 1000)
    page.hide()
    vi.advanceTimersByTime(STARTUP_STALL_TIMEOUT_MS * 10)
    expect(onStall).not.toHaveBeenCalled()
  })

  it('does not start counting when it is created hidden', () => {
    const page = createFakePage('hidden')
    const onStall = vi.fn()
    createStartupStallWatch(onStall, STARTUP_STALL_TIMEOUT_MS, {
      env: page.env,
    })
    vi.advanceTimersByTime(STARTUP_STALL_TIMEOUT_MS * 3)
    expect(onStall).not.toHaveBeenCalled()
  })

  it('reloads the same source and restarts the budget when the tab is visible again', () => {
    const page = createFakePage('visible')
    const onStall = vi.fn()
    const onResume = vi.fn()
    createStartupStallWatch(onStall, STARTUP_STALL_TIMEOUT_MS, {
      env: page.env,
      onResume,
    })
    page.hide()
    vi.advanceTimersByTime(60_000)
    page.show()
    expect(onResume).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(STARTUP_STALL_TIMEOUT_MS - 1)
    expect(onStall).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(onStall).toHaveBeenCalledTimes(1)
  })

  it('reloads on pageshow (persisted) and on resume', () => {
    const page = createFakePage('visible')
    const onResume = vi.fn()
    createStartupStallWatch(vi.fn(), STARTUP_STALL_TIMEOUT_MS, {
      env: page.env,
      onResume,
    })
    page.pagehide()
    page.restore(false)
    expect(onResume).not.toHaveBeenCalled()
    page.restore(true)
    expect(onResume).toHaveBeenCalledTimes(1)
    page.hide()
    page.resume()
    expect(onResume).toHaveBeenCalledTimes(2)
  })

  it('does not reload on a visibilitychange that never hid the tab', () => {
    const page = createFakePage('visible')
    const onResume = vi.fn()
    createStartupStallWatch(vi.fn(), STARTUP_STALL_TIMEOUT_MS, {
      env: page.env,
      onResume,
    })
    page.show()
    expect(onResume).not.toHaveBeenCalled()
  })

  it('never reloads once the media loaded', () => {
    const page = createFakePage('visible')
    const onResume = vi.fn()
    const watch = createStartupStallWatch(vi.fn(), STARTUP_STALL_TIMEOUT_MS, {
      env: page.env,
      onResume,
    })
    watch.markLoaded()
    page.hide()
    page.show()
    page.restore(true)
    expect(onResume).not.toHaveBeenCalled()
  })

  it('reloads once when resume, pageshow and visible all report one absence', () => {
    const page = createFakePage('visible')
    const onResume = vi.fn()
    createStartupStallWatch(vi.fn(), STARTUP_STALL_TIMEOUT_MS, {
      env: page.env,
      onResume,
    })
    page.hide()
    page.resume()
    page.restore(true)
    page.show()
    expect(onResume).toHaveBeenCalledTimes(1)
  })

  it('does not reload on resume or pageshow when the tab never went away', () => {
    const page = createFakePage('visible')
    const onResume = vi.fn()
    createStartupStallWatch(vi.fn(), STARTUP_STALL_TIMEOUT_MS, {
      env: page.env,
      onResume,
    })
    page.resume()
    page.restore(true)
    expect(onResume).not.toHaveBeenCalled()
  })

  it('still fails over when the reload throws', () => {
    const page = createFakePage('hidden')
    const onStall = vi.fn()
    createStartupStallWatch(onStall, STARTUP_STALL_TIMEOUT_MS, {
      env: page.env,
      onResume: () => {
        throw new Error('reload failed')
      },
    })
    page.show()
    vi.advanceTimersByTime(STARTUP_STALL_TIMEOUT_MS)
    expect(onStall).toHaveBeenCalledTimes(1)
  })

  it('gives a full budget after return, whatever was spent before hiding', () => {
    const page = createFakePage('visible')
    const onStall = vi.fn()
    createStartupStallWatch(onStall, 1000, { env: page.env })
    vi.advanceTimersByTime(900)
    page.hide()
    vi.advanceTimersByTime(10_000)
    page.show()
    vi.advanceTimersByTime(999)
    expect(onStall).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(onStall).toHaveBeenCalledTimes(1)
  })
})
