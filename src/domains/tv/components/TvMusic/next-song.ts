/**
 * The song after this one.
 *
 * @module domains/tv/components/TvMusic/next-song
 */
import { dispatch } from '@player/commands'
import { runQueueEnd } from '@player/services/queue-end'
import { selectUpcomingUids } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaItem } from '@player/types'

/**
 * Goes on in the queue; an empty one continues with something similar.
 *
 * @returns `false` when there is nothing to go on with
 */
export const playNextSong = async (item: MediaItem): Promise<boolean> => {
  if (selectUpcomingUids(playerStore.getState()).length === 0)
    return runQueueEnd('similar', item)
  dispatch({ type: 'next', reason: 'user' })
  return true
}
