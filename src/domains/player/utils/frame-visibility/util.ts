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
 */
export const isVideoShown = (
  kind: MediaKind | undefined,
  status: PlaybackStatus,
  durationSeconds: number
): boolean => {
  if (kind !== 'episode') return true
  if (status === 'playing' || status === 'ended') return true
  return status === 'paused' && durationSeconds > 0
}
