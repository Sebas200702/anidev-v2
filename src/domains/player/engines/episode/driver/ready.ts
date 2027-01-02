/**
 * Waiting for a `<video>` element to become playable.
 *
 * @module domains/player/engines/episode/driver/ready
 */
import {
  createStartupStallWatch,
  type PageLifecycleEnv,
} from '@player/engines/episode/failover'

/**
 * Resolves on `canplay`; rejects on a media error, a startup stall or when
 * `signal` aborts (the abort rejects with an `AbortError`).
 *
 * @param video - Element whose source was just set
 * @param signal - Cancels the wait
 * @param onFail - Releases the source on any rejection
 * @param stallMs - Startup stall limit (defaults to the failover one)
 * @param reload - Reloads the same source when the tab returns (or the page
 * is restored) before the media became playable; a hidden tab never stalls
 * @param lifecycle - Tab lifecycle (defaults to the browser's)
 */
export const waitUntilPlayable = (
  video: HTMLVideoElement,
  signal: AbortSignal,
  onFail: () => void,
  stallMs?: number,
  reload?: () => void,
  lifecycle?: PageLifecycleEnv
) =>
  new Promise<void>((resolve, reject) => {
    const stall = createStartupStallWatch(
      () => fail(new Error('startup-stall')),
      stallMs,
      { env: lifecycle, onResume: reload }
    )
    // A file with its index at the end loads in pieces before it can play.
    const DATA_EVENTS = ['progress', 'loadedmetadata']
    const cleanup = () => {
      stall.dispose()
      for (const name of DATA_EVENTS)
        video.removeEventListener(name, stall.markProgress)
      video.removeEventListener('canplay', onCanPlay)
      video.removeEventListener('error', onError)
      signal.removeEventListener('abort', onAbort)
    }
    const fail = (error: Error) => {
      cleanup()
      onFail()
      reject(error)
    }
    const onCanPlay = () => {
      cleanup()
      resolve()
    }
    const onError = () => fail(new Error('media-error'))
    const onAbort = () =>
      fail(new DOMException('Load aborted', 'AbortError') as Error)
    if (signal.aborted) return onAbort()
    for (const name of DATA_EVENTS)
      video.addEventListener(name, stall.markProgress)
    video.addEventListener('canplay', onCanPlay)
    video.addEventListener('error', onError)
    signal.addEventListener('abort', onAbort)
  })
