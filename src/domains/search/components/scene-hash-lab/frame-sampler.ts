/**
 * Samples a playing video at a fixed rate: `requestVideoFrameCallback` when
 * available, a timer otherwise.
 *
 * @module domains/search/components/scene-hash-lab/frame-sampler
 */

/** Calls `onSample(mediaTimeSeconds)` ~`fps` times per media second. */
export const startSampler = (
  video: HTMLVideoElement,
  fps: number,
  onSample: (mediaTime: number) => void
): (() => void) => {
  const step = 1 / fps
  let last = -Infinity
  let stopped = false

  if (typeof video.requestVideoFrameCallback === 'function') {
    const tick: VideoFrameRequestCallback = (_now, meta) => {
      if (stopped) return
      if (meta.mediaTime - last >= step - 0.02) {
        last = meta.mediaTime
        onSample(meta.mediaTime)
      }
      video.requestVideoFrameCallback(tick)
    }
    // A backward seek must not wait for the media to pass the old position.
    const onSeeked = () => {
      last = -Infinity
    }
    video.addEventListener('seeked', onSeeked)
    video.requestVideoFrameCallback(tick)
    return () => {
      stopped = true
      video.removeEventListener('seeked', onSeeked)
    }
  }

  const media: HTMLVideoElement = video
  const timer = setInterval(() => {
    if (media.paused || media.currentTime === last) return
    last = media.currentTime
    onSample(last)
  }, 1000 * step)
  return () => clearInterval(timer)
}
