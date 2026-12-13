/**
 * Waiting for the element to paint a frame after a source switch.
 *
 * @module domains/player/engines/episode/switch/paint
 */

/** Longest the loading cover waits for a frame before giving up. */
export const SWITCH_PAINT_TIMEOUT_MS = 1000

type FrameVideo = Pick<HTMLVideoElement, 'requestVideoFrameCallback'> &
  Partial<Pick<HTMLVideoElement, 'cancelVideoFrameCallback'>>

/**
 * Resolves when `video` presented a frame (`requestVideoFrameCallback`), at
 * once when the browser lacks it, or after {@link SWITCH_PAINT_TIMEOUT_MS}
 * so a stuck decoder never keeps the cover up.
 *
 * @param video - Element whose new source just became playable
 * @param timeoutMs - Fallback limit
 */
export const waitForPaintedFrame = (
  video: unknown,
  timeoutMs: number = SWITCH_PAINT_TIMEOUT_MS
): Promise<void> => {
  const { requestVideoFrameCallback: request, cancelVideoFrameCallback } =
    video as FrameVideo
  if (!request) return Promise.resolve()
  return new Promise<void>((resolve) => {
    const handle = request.call(video, () => done())
    const timer = setTimeout(() => done(), timeoutMs)
    const done = () => {
      clearTimeout(timer)
      cancelVideoFrameCallback?.call(video, handle)
      resolve()
    }
  })
}
