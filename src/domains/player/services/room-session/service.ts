/**
 * Hands the player over to a room and takes it back.
 *
 * @module domains/player/services/room-session/service
 * @remarks
 * The person's own queue is set aside on entering and comes back, paused at
 * the same second, on leaving. While a room is on, nothing is written to the
 * saved queue (see `persist.ts`), so a reload finds the person's own.
 */
import { resetTransport, setTransport } from '@player/commands/dispatch'
import { createQueueState } from '@player/services/queue'
import { createPlayback } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import type { PlayerState } from '@player/stores/use-player-store/types'
import { getPositionAt } from '@player/utils/playback-position'
import {
  NO_ROOM,
  type PlayerRoom,
  type RoomSessionState,
  roomSessionStore,
} from '@player/services/room-state'

type OwnQueue = Pick<PlayerState, 'queue' | 'playback'>

let own: OwnQueue | undefined

const pauseHere = ({ queue, playback }: OwnQueue): OwnQueue => ({
  queue,
  playback: createPlayback(
    playback.uid ?? undefined,
    getPositionAt(playback, Date.now()),
    'paused',
    playback.rate
  ),
})

/** Puts `room` in charge of the player; a second call swaps the room. */
export const enterRoom = (room: PlayerRoom): void => {
  if (!roomSessionStore.getState().room) {
    const { queue, playback } = playerStore.getState()
    own = pauseHere({ queue, playback })
  }
  roomSessionStore.setState({ ...NO_ROOM, room })
  setTransport(room.transport)
  playerStore.setState({
    queue: createQueueState(),
    playback: createPlayback(undefined, 0, 'idle'),
  })
}

/** Updates what the surfaces show about the room. */
export const updateRoom = (
  change: Partial<Omit<RoomSessionState, 'room'>>
): void => {
  if (roomSessionStore.getState().room) roomSessionStore.setState(change)
}

/** Gives the player back to the person, with their own queue paused. */
export const leaveRoom = (): void => {
  if (!roomSessionStore.getState().room) return
  roomSessionStore.setState(NO_ROOM)
  resetTransport()
  if (own) playerStore.setState(own)
  own = undefined
}
