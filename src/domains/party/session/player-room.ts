/**
 * What the player gets when a room takes it over.
 *
 * @module domains/party/session/player-room
 * @remarks
 * The session knows no components: whoever draws the room hands its surfaces
 * over before joining (see `components/room-surfaces`).
 */
import type { PlayerRoom } from '@player/services/room-session'
import { roomControls, roomTransport } from './actions'
import { reportEnded } from './ended'
import { setAway } from './player-bridge'
import { takePage } from './take-page'

/** Parts of the room the player shows outside the room's page. */
export type RoomSurfaces = Pick<PlayerRoom, 'Panel' | 'Overlay'>

let surfaces: RoomSurfaces = {}

export const setRoomSurfaces = (next: RoomSurfaces): void => {
  surfaces = next
}

export const createPlayerRoom = (code: string): PlayerRoom => ({
  href: `/party/${code}`,
  controls: roomControls,
  transport: roomTransport,
  onItemEnded: reportEnded,
  setAway,
  take: takePage,
  ...surfaces,
})
