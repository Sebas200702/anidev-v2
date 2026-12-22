/**
 * Contract between the player and whoever drives it as a shared room.
 *
 * @module domains/player/services/room-session/types
 * @remarks
 * The player knows nothing about parties: a room hands over its controls and
 * its queue transport, and the player routes every surface through them.
 */
import type { PlaybackControls } from '@player/services/coordinator/controls'
import type { QueueTransport } from '@player/services/transport'

/** Shared actions a person may be locked out of. */
export type RoomAction = 'play' | 'skip' | 'seek' | 'rate'

/** The controls that act on everybody; volume and captions stay personal. */
export type RoomControls = Pick<
  PlaybackControls,
  'play' | 'pause' | 'toggle' | 'seek' | 'setRate'
>

/** Someone shown on the strip of the floating player. */
export interface RoomPerson {
  id: string
  name: string
  avatar?: string | null
}

/** A room driving the player. */
export interface PlayerRoom {
  /** Page of the room. */
  href: string
  controls: RoomControls
  transport: QueueTransport
  /** The current item reached its end on this device. */
  onItemEnded: (uid: string) => void
}

/** What the player's surfaces read about the room. */
export interface RoomSessionState {
  room: PlayerRoom | null
  name: string
  people: readonly RoomPerson[]
  /** Actions this person may not do; the room answers the press. */
  locked: readonly RoomAction[]
}
