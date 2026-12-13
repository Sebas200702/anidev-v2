/**
 * Frame loop clock: native video frame callbacks or deduplicated rAF polling.
 *
 * @module domains/player/__tests__/engines/frame-loop-clock
 */
import { createVideoClock } from '@player/filters/frame-loop/clock'
import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => vi.unstubAllGlobals())

describe('createVideoClock with requestVideoFrameCallback', () => {
  it('forwards the media time of each presented frame', () => {
    const video = {
      requestVideoFrameCallback: vi.fn(
        (cb: (now: number, meta: { mediaTime: number }) => void) => {
          cb(0, { mediaTime: 4.2 })
          return 11
        }
      ),
      cancelVideoFrameCallback: vi.fn(),
    }
    const clock = createVideoClock(video as unknown as HTMLVideoElement)
    const seen = vi.fn()
    expect(clock.request(seen)).toBe(11)
    expect(seen).toHaveBeenCalledWith(4.2)
    clock.cancel(11)
    expect(video.cancelVideoFrameCallback).toHaveBeenCalledWith(11)
  })
})

describe('createVideoClock without requestVideoFrameCallback', () => {
  it('polls rAF and only reports frames whose currentTime changed', () => {
    const frames: (() => void)[] = []
    vi.stubGlobal('requestAnimationFrame', (cb: () => void) => {
      frames.push(cb)
      return frames.length
    })
    const video = { currentTime: 1 }
    const clock = createVideoClock(video as HTMLVideoElement)
    const seen = vi.fn()

    clock.request(seen)
    frames.shift()?.()
    expect(seen).toHaveBeenCalledWith(1)

    // Same time again: no callback, the poll re-arms itself.
    clock.request(seen)
    frames.shift()?.()
    expect(seen).toHaveBeenCalledTimes(1)
    expect(frames).toHaveLength(1)

    video.currentTime = 2
    frames.shift()?.()
    expect(seen).toHaveBeenLastCalledWith(2)
  })

  it('cancels through cancelAnimationFrame', () => {
    const cancel = vi.fn()
    vi.stubGlobal('cancelAnimationFrame', cancel)
    createVideoClock({} as HTMLVideoElement).cancel(5)
    expect(cancel).toHaveBeenCalledWith(5)
  })
})
