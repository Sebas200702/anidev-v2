/**
 * Detects the first real, painted play of a surface's video.
 *
 * @module domains/player/utils/frame-visibility/first-play
 * @remarks
 * The store can say `playing` while the browser blocks autoplay, so the
 * element is the source of truth: the poster is released only after the video
 * fires `playing` and paints a frame (no black flash).
 */

/** Minimal surface contract (an element, or a fake in tests). */
export interface PlaySurface extends EventTarget {
  querySelector(selector: string): unknown
}

interface WatchedVideo {
  paused: boolean
  readyState: number
  requestVideoFrameCallback?: (callback: () => void) => number
  cancelVideoFrameCallback?: (handle: number) => void
}

/**
 * Calls `onPlayed` once the surface's video is playing and has painted a frame.
 *
 * @param surface - Element holding the engine's `<video>`
 * @param onPlayed - Called at most once
 * @returns Stop function that cancels any pending frame callback
 */
export const watchFirstPlay = (
  surface: PlaySurface,
  onPlayed: () => void
): (() => void) => {
  let isStopped = false
  let pending: { video: WatchedVideo; handle: number } | undefined
  const awaitFrame = (video: WatchedVideo) => {
    if (isStopped || pending) return
    const done = () => {
      if (!isStopped) onPlayed()
    }
    if (!video.requestVideoFrameCallback) return done()
    pending = { video, handle: video.requestVideoFrameCallback(done) }
  }
  const onPlaying = (event: Event) =>
    awaitFrame(event.target as unknown as WatchedVideo)
  surface.addEventListener('playing', onPlaying, true)
  const current = surface.querySelector('video') as WatchedVideo | null
  if (current && !current.paused && current.readyState >= 3) awaitFrame(current)
  return () => {
    isStopped = true
    surface.removeEventListener('playing', onPlaying, true)
    pending?.video.cancelVideoFrameCallback?.(pending.handle)
  }
}
