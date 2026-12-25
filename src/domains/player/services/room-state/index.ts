/**
 * Public exports of the room state unit: a leaf any player code may read.
 *
 * @module domains/player/services/room-state
 */
export { isInRoom, NO_ROOM, roomSessionStore } from './store'
export type {
  PlayerRoom,
  RoomAddResult,
  RoomAction,
  RoomControls,
  RoomPerson,
  RoomSessionState,
} from './types'
export { isSameCut, type RoomVersion } from './version'
