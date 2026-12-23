/**
 * The X of the floating player.
 *
 * @module domains/player/commands/close-player
 * @remarks
 * On one's own it empties the queue. In a room the player *is* the room, so
 * closing it leaves: one's own queue comes back, paused and out of sight.
 */
import { roomSessionStore } from '@player/services/room-state'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { dispatch } from './dispatch'

export const closePlayer = (): void => {
  const { room } = roomSessionStore.getState()
  if (!room?.leave) {
    dispatch({ type: 'clear' })
    return
  }
  room.leave()
  const own = selectCurrentItem(playerStore.getState())
  playerStore.setState(({ ui }) => ({
    ui: { ...ui, layerMode: 'hidden', dismissedUid: own?.uid },
  }))
}
