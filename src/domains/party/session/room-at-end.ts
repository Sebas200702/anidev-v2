/**
 * Whether the room itself is at the end of its item.
 *
 * @module domains/party/session/room-at-end
 * @remarks
 * A device whose own media ends early (a seek past a shorter or partly loaded
 * source, another cut, a broken stream) must not skip the episode for everyone.
 */
import type { PartyPlaybackState } from '@party/schemas'
import { playerStore } from '@player/stores/use-player-store/store'
import { roomPosition } from './player-bridge'

/**
 * Slack before the length: sources differ by a few seconds (credits, trims),
 * so a room this close to the end counts as ended.
 */
export const END_MARGIN_SECONDS = 10

/** Length of `uid` as the local player knows it, if it has loaded it. */
const knownLength = (uid: string | null): number | undefined => {
  if (uid === null) return undefined
  const { playback } = playerStore.getState()
  const length = playback.uid === uid ? playback.durationSeconds : undefined
  return length && length > 0 ? length : undefined
}

/**
 * `true` when a local `ended` may be reported to the room.
 *
 * Reports when the length is unknown (nothing to compare against) or the room
 * is not playing (a paused room is not advancing, so the device is the only
 * signal left); otherwise the room clock must be within the end margin.
 */
export const isRoomAtEnd = (playback: PartyPlaybackState): boolean => {
  const length = knownLength(playback.uid)
  if (length === undefined || playback.status !== 'playing') return true
  return roomPosition(playback) >= length - END_MARGIN_SECONDS
}
