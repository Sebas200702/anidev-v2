/**
 * React hooks over the room driving the player.
 *
 * @module domains/player/services/room-session/hooks
 */
import { useStore } from 'zustand'
import { roomSessionStore } from './store'
import type { RoomAction, RoomSessionState } from './types'

/** The room state; the server and the first paint see no room. */
export const useRoomSession = <T>(select: (state: RoomSessionState) => T): T =>
  useStore(roomSessionStore, select)

/** Whether `action` is locked for this person. */
export const useIsLocked = (action: RoomAction): boolean =>
  useRoomSession((state) => state.locked.includes(action))
