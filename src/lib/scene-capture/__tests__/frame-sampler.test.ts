/**
 * Sampler: fps spacing and the backward-seek reset.
 *
 * @module lib/scene-capture/__tests__/frame-sampler
 */
import { describe, expect, it, vi } from 'vitest'
import { startSampler } from '@lib/scene-capture/frame-sampler'

const fakeVideo = () => {
  const listeners = new Map<string, () => void>()
  let callback: VideoFrameRequestCallback | undefined
  const video = {
    requestVideoFrameCallback: (cb: VideoFrameRequestCallback) => {
      callback = cb
      return 1
    },
    addEventListener: (type: string, fn: () => void) =>
      void listeners.set(type, fn),
    removeEventListener: (type: string) => void listeners.delete(type),
  } as unknown as HTMLVideoElement
  const frame = (mediaTime: number) =>
    callback?.(0, { mediaTime } as VideoFrameCallbackMetadata)
  return { video, frame, fire: (type: string) => listeners.get(type)?.() }
}

describe('startSampler', () => {
  it('spaces samples by 1/fps of media time', () => {
    const { video, frame } = fakeVideo()
    const onSample = vi.fn()
    startSampler(video, 3, onSample)
    for (let i = 0; i < 48; i++) frame(i / 24) // 2 s of 24 fps video
    const times = onSample.mock.calls.map(([t]) => t as number)
    expect(times.length).toBe(6)
    for (let i = 1; i < times.length; i++)
      expect(times[i] - times[i - 1]).toBeGreaterThanOrEqual(1 / 3 - 0.02)
  })

  it('resamples right after a backward seek (last resets on seeked)', () => {
    const { video, frame, fire } = fakeVideo()
    const onSample = vi.fn()
    startSampler(video, 3, onSample)
    frame(100)
    frame(100.05)
    expect(onSample).toHaveBeenCalledTimes(1)
    fire('seeked')
    frame(10)
    expect(onSample).toHaveBeenCalledTimes(2)
    expect(onSample).toHaveBeenLastCalledWith(10)
  })

  it('stops sampling and unbinds on cleanup', () => {
    const { video, frame } = fakeVideo()
    const onSample = vi.fn()
    const stop = startSampler(video, 3, onSample)
    stop()
    frame(5)
    expect(onSample).not.toHaveBeenCalled()
  })

  describe('when frame callbacks stall', () => {
    const stalled = (rvfc: boolean) => {
      const listeners = new Map<string, () => void>()
      let callback: VideoFrameRequestCallback | undefined
      const state = { currentTime: 0, paused: false, ended: false }
      const video = {
        get currentTime() {
          return state.currentTime
        },
        get paused() {
          return state.paused
        },
        get ended() {
          return state.ended
        },
        ...(rvfc
          ? {
              requestVideoFrameCallback: (cb: VideoFrameRequestCallback) => {
                callback = cb
                return 1
              },
            }
          : {}),
        addEventListener: (type: string, fn: () => void) =>
          void listeners.set(type, fn),
        removeEventListener: (type: string) => void listeners.delete(type),
      } as unknown as HTMLVideoElement
      const play = (ms: number) => {
        for (let i = 0; i < ms / 100; i++) {
          state.currentTime += 0.1
          vi.advanceTimersByTime(100)
        }
      }
      return {
        video,
        state,
        play,
        frame: (t: number) =>
          callback?.(0, { mediaTime: t } as VideoFrameCallbackMetadata),
      }
    }

    it('samples from currentTime when requestVideoFrameCallback never fires', () => {
      vi.useFakeTimers()
      const { video, play } = stalled(true)
      const onSample = vi.fn()
      const stop = startSampler(video, 3, onSample)
      play(6000)
      stop()
      vi.useRealTimers()
      expect(onSample.mock.calls.length).toBeGreaterThanOrEqual(8)
    })

    it('does not double-sample while callbacks are alive and not while paused', () => {
      vi.useFakeTimers()
      const { video, state, play, frame } = stalled(true)
      const onSample = vi.fn()
      const stop = startSampler(video, 3, onSample)
      for (let i = 0; i < 40; i++) {
        state.currentTime += 0.1
        frame(state.currentTime)
        vi.advanceTimersByTime(100)
      }
      const alive = onSample.mock.calls.length
      expect(alive).toBeLessThanOrEqual(13)
      state.paused = true
      play(5000)
      expect(onSample.mock.calls.length).toBe(alive)
      stop()
      vi.useRealTimers()
    })
  })
})
