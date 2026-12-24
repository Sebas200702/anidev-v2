/**
 * Pure transition of the playback state for a playback command.
 *
 * @module domains/party/utils/apply-playback
 * @remarks
 * Every transition re-anchors `positionAt` at the server's `nowMs`, so the
 * position is derived from one clock and clients correct drift against it.
 * Choosing an item plays it: whoever may pick but not press play would
 * otherwise leave the room stopped.
 * Re-anchoring on a rate change keeps the time already played at the old speed.
 */
import type { PartyPlaybackCommand, PartyPlaybackState } from '@party/schemas'
import { derivePosition } from './playback-position'

const idleState = (nowMs: number): PartyPlaybackState => ({
  uid: null,
  status: 'idle',
  positionAt: { position: 0, wallClock: nowMs },
  rate: 1,
})

/** The version belongs to what was on: another item starts without one. */
const versionFor = (current: PartyPlaybackState, uid: string | null) =>
  current.uid === uid ? {} : { version: undefined }

/** The state after `command`, without mutating `state`. */
export const applyPlaybackCommand = (
  state: PartyPlaybackState | undefined,
  command: PartyPlaybackCommand,
  nowMs: number
): PartyPlaybackState => {
  const current = state ?? idleState(nowMs)
  const reached = derivePosition(current, nowMs)
  const anchored = (position: number) => ({ position, wallClock: nowMs })

  switch (command.type) {
    case 'play':
      return {
        ...current,
        status: 'playing',
        positionAt: anchored(command.payload?.position ?? reached),
      }
    case 'pause':
      return { ...current, status: 'paused', positionAt: anchored(reached) }
    case 'seek':
      return { ...current, positionAt: anchored(command.payload.position) }
    case 'rate':
      return {
        ...current,
        rate: command.payload.rate,
        positionAt: anchored(reached),
      }
    case 'setCurrent':
      return {
        ...current,
        ...versionFor(current, command.payload.uid),
        uid: command.payload.uid,
        status: command.payload.uid === null ? 'idle' : 'playing',
        positionAt: anchored(0),
      }
  }
}

/**
 * Switches the room to another item (or to none), rewound to the start.
 *
 * @remarks
 * Queue navigation keeps a playing room playing; a paused or idle room stays
 * paused. `uid: null` empties the player.
 */
export const switchCurrent = (
  state: PartyPlaybackState | undefined,
  uid: string | null,
  nowMs: number
): PartyPlaybackState => {
  const current = state ?? idleState(nowMs)
  // Skipping again before the last one loaded is still a room that plays.
  const wasPlaying = ['playing', 'loading'].includes(current.status)
  const status = uid !== null && wasPlaying ? 'playing' : 'paused'
  return {
    ...current,
    ...versionFor(current, uid),
    uid,
    status: uid === null ? 'idle' : status,
    positionAt: { position: 0, wallClock: nowMs },
  }
}

/** Starts `uid` from the beginning: the first thing queued in an idle room. */
export const startItem = (
  state: PartyPlaybackState | undefined,
  uid: string,
  nowMs: number
): PartyPlaybackState => ({
  ...switchCurrent(state, uid, nowMs),
  status: 'playing',
})
