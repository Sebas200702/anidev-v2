/**
 * Samples a playing video at a fixed rate: `requestVideoFrameCallback` when
 * it fires, a timer reading `currentTime` when it does not.
 *
 * @module lib/scene-capture/frame-sampler
 * @remarks
 * Occluded or background-throttled windows stop delivering video frame
 * callbacks while the video keeps playing. A timer at the sampling rate
 * covers that: it only samples when no callback arrived for `STALL_MS`, and
 * yields again as soon as callbacks resume.
 */

/** Silence of the frame callback after which the timer takes over. */
export const STALL_MS = 1500

/** Calls `onSample(mediaTimeSeconds)` ~`fps` times per media second. */
export const startSampler = (
  video: HTMLVideoElement,
  fps: number,
  onSample: (mediaTime: number) => void
): (() => void) => {
  const step = 1 / fps
  let last = -Infinity
  let stopped = false
  let lastFrameAt = Date.now()
  const hasCallback = typeof video.requestVideoFrameCallback === 'function'

  const take = (mediaTime: number) => {
    if (mediaTime - last >= step - 0.02) {
      last = mediaTime
      onSample(mediaTime)
    }
  }
  // A backward seek must not wait for the media to pass the old position.
  const onSeeked = () => {
    last = -Infinity
  }
  video.addEventListener('seeked', onSeeked)

  if (hasCallback) {
    const tick: VideoFrameRequestCallback = (_now, meta) => {
      if (stopped) return
      lastFrameAt = Date.now()
      if (meta.mediaTime - last >= step - 0.02) {
        last = meta.mediaTime
        onSample(meta.mediaTime)
      }
      video.requestVideoFrameCallback(tick)
    }
    video.requestVideoFrameCallback(tick)
  }

  const timer = setInterval(() => {
    if (video.paused || video.ended) return
    if (hasCallback && Date.now() - lastFrameAt < STALL_MS) return
    if (video.currentTime === last) return
    take(video.currentTime)
  }, 500 * step)

  return () => {
    stopped = true
    clearInterval(timer)
    video.removeEventListener('seeked', onSeeked)
  }
}
