/**
 * Real clock for the frame loop.
 *
 * @module domains/player/filters/frame-loop/clock
 */
import type { FrameClock } from './service'

type VideoFrameCallback = (now: number, metadata: { mediaTime: number }) => void

type VideoWithCallback = HTMLVideoElement & {
  requestVideoFrameCallback?: (callback: VideoFrameCallback) => number
  cancelVideoFrameCallback?: (handle: number) => void
}

/**
 * Clock bound to a video: `requestVideoFrameCallback` when present,
 * otherwise `requestAnimationFrame` deduplicated by `currentTime`.
 */
export function createVideoClock(video: HTMLVideoElement): FrameClock {
  const el = video as VideoWithCallback
  const {
    requestVideoFrameCallback: request,
    cancelVideoFrameCallback: cancel,
  } = el
  if (request && cancel) {
    return {
      request: (cb) => request.call(el, (_now, meta) => cb(meta.mediaTime)),
      cancel: (id) => cancel.call(el, id),
    }
  }
  let last = Number.NaN
  const poll = (cb: (mediaTime: number) => void): number =>
    requestAnimationFrame(() => {
      if (video.currentTime === last) {
        poll(cb)
        return
      }
      last = video.currentTime
      cb(last)
    })
  return { request: poll, cancel: (id) => cancelAnimationFrame(id) }
}
