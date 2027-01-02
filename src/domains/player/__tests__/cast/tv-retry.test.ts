import { createRetry } from '@player/components/cast-tv/retry'
import type { LoadRequest } from '@player/components/cast-tv/sdk-types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const request = { media: { contentType: 'video/mp4' }, currentTime: 5 }

describe('a source that fails on the TV', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it('is asked for again where it was, waiting longer each time', () => {
    const load = vi.fn()
    const retry = createRetry({ load, isPlaying: () => false })
    retry.keep(request as LoadRequest)
    retry.at(42)

    expect(retry.fail()).toBe(true)
    vi.advanceTimersByTime(1000)
    expect(load).toHaveBeenCalledTimes(1)
    const again = load.mock.calls[0]?.[0] as LoadRequest
    expect(again.currentTime).toBe(42)
    expect(retry.isRetry(again)).toBe(true)

    retry.fail()
    vi.advanceTimersByTime(1000)
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('gives up after the last attempt and starts over on a new load', () => {
    const retry = createRetry({ load: vi.fn(), isPlaying: () => false })
    retry.keep(request as LoadRequest)
    const answers = Array.from({ length: 7 }, () => {
      const isRetried = retry.fail()
      vi.advanceTimersByTime(30_000)
      return isRetried
    })

    expect(answers).toEqual([true, true, true, true, true, true, false])
    expect(retry.isLeft()).toBe(false)
    retry.keep(request as LoadRequest)
    expect(retry.isLeft()).toBe(true)
  })

  it('leaves a source that came back by itself', () => {
    const load = vi.fn()
    const retry = createRetry({ load, isPlaying: () => true })
    retry.keep(request as LoadRequest)
    retry.fail()
    vi.advanceTimersByTime(1000)

    expect(load).not.toHaveBeenCalled()
  })
})
