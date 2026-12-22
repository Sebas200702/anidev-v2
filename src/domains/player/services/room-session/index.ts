/**
 * Public exports of the room session unit.
 *
 * @module domains/player/services/room-session
 */
export { useIsLocked, useRoomSession } from './hooks'
export { enterRoom, leaveRoom, updateRoom } from './service'
export { isInRoom, roomSessionStore } from '@player/services/room-state'
export type {
  PlayerRoom,
  RoomAction,
  RoomControls,
  RoomPerson,
  RoomSessionState,
} from '@player/services/room-state'
