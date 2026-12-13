/**
 * "Up next" clear action of the queue.
 *
 * @module domains/player/components/QueueColumn/clear-upcoming
 */
import { dispatch } from '@player/commands'
import { playerStore } from '@player/stores/use-player-store/store'

/**
 * Removes every row after the cursor.
 *
 * @remarks
 * The `clear` command empties the whole queue (the mini-player's close uses
 * it); the group's own button must keep the item that is playing and the
 * history.
 */
export const clearUpcoming = (): void => {
  const { queue } = playerStore.getState()
  for (const uid of queue.playOrder.slice(queue.cursor + 1))
    dispatch({ type: 'remove', uid })
}
