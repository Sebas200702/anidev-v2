/**
 * Derives the current position from a wall-clock anchor.
 *
 * @module domains/player/utils/playback-position/util
 * @remarks
 * `PlaybackState` stores `positionAt { position, wallClock }` instead of
 * streaming `timeupdate`, so any client (or a party participant with a synced
 * clock) can compute where playback is at any instant.
 */
import type { PlaybackState } from '@player/types'

/**
 * Position in seconds at `now` (epoch ms): the anchor advanced by elapsed
 * time times `rate` while playing, the anchor itself otherwise.
 */
export const getPositionAt = (playback: PlaybackState, now: number): number => {
  const { position, wallClock } = playback.positionAt
  if (playback.status !== 'playing') return position
  const elapsedSeconds = Math.max(now - wallClock, 0) / 1000
  return position + elapsedSeconds * playback.rate
}
