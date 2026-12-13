/**
 * Position derivation for a shared playback state.
 *
 * @module domains/party/utils/playback-position
 */
import type { PartyPlaybackState } from '@party/schemas'

/**
 * Position, in seconds, the room is at `nowMs`.
 *
 * @remarks
 * Only `'playing'` advances. Elapsed time is clamped at zero so a reader whose
 * clock is behind the writer's never sees the position go backwards.
 */
export const derivePosition = (state: PartyPlaybackState, nowMs: number) => {
  const { position, wallClock } = state.positionAt
  if (state.status !== 'playing') return position
  const elapsedSeconds = Math.max(0, nowMs - wallClock) / 1000
  return position + elapsedSeconds * state.rate
}
