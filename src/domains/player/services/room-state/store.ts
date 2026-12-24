/**
 * State of the room driving the player, if any.
 *
 * @module domains/player/services/room-state/store
 * @remarks
 * A leaf: the controls and the coordinator read it, so it imports no player
 * code besides types.
 */
import { createStore } from 'zustand/vanilla'
import type { RoomSessionState } from './types'

/** No room: every surface acts on this device only. */
export const NO_ROOM: RoomSessionState = {
  room: null,
  name: '',
  people: [],
  locked: [],
  off: [],
  waiting: 0,
  isWaiting: false,
  version: null,
}

export const roomSessionStore = createStore<RoomSessionState>()(() => NO_ROOM)

/** Whether a room drives the player right now. */
export const isInRoom = (): boolean => roomSessionStore.getState().room !== null
