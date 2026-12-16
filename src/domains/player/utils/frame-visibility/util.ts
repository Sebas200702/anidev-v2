/**
 * Whether the engine surface may show its video, or the artwork must stay.
 *
 * @module domains/player/utils/frame-visibility/util
 */
import type { MediaKind, PlaybackStatus } from '@player/types'

/**
 * An episode's video stays hidden until it has a frame to show, so loading,
 * retrying and failed states keep the item artwork (behind the scrim) instead
 * of a black box. Other kinds draw their own surface.
 *
 * @param kind - Kind of the current item
 * @param status - Playback status
 * @param durationSeconds - Known duration; `0` until metadata loaded
 * @param hasPlayed - Whether this item was played at least once; until then
 * the poster stays, even when the element is ready and paused (black frame)
 */
export const isVideoShown = (
  kind: MediaKind | undefined,
  status: PlaybackStatus,
  durationSeconds: number,
  hasPlayed: boolean
): boolean => {
  if (kind !== 'episode') return true
  if (!hasPlayed) return false
  if (status === 'playing' || status === 'ended') return true
  return status === 'paused' && durationSeconds > 0
}

/**
 * Surface classes that keep the artwork visible. The enhancement canvas draws
 * the (paused) video frame on its own, so it is hidden with the video.
 *
 * @param args - Same inputs as {@link isVideoShown}
 */
export const getHiddenFrameClass = (
  ...args: Parameters<typeof isVideoShown>
): string =>
  isVideoShown(...args) ? '' : '[&_video]:opacity-0 [&_canvas]:opacity-0'
