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
})
