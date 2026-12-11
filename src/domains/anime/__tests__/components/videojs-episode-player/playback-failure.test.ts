/**
 * Unit tests for fatal-error classification and the startup stall watch.
 *
 * @module domains/anime/__tests__/components/videojs-episode-player/playback-failure
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createStartupStallWatch,
  isFatalPlaybackError,
  STARTUP_STALL_TIMEOUT_MS,
} from '@anime/components/videojs-episode-player/playback-failure'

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
