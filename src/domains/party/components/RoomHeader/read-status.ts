/**
 * How close this device is to the room's second.
 *
 * @module domains/party/components/RoomHeader/read-status
 */
import type { SyncStatus } from '@party/components/SyncGauge'
import type { PartySessionState } from '@party/session'

/** Nothing to say once the room is over. */
export const readStatus = (
  state: PartySessionState
): SyncStatus | undefined => {
  if (state.ending) return undefined
  if (state.connection === 'reconnecting') return 'reconnecting'
  if (state.connection !== 'live') return 'connecting'
  // This device stopped while the room plays on.
  if (state.isHeld) return 'held'
  return state.isCatchingUp ? 'catching' : 'synced'
}
