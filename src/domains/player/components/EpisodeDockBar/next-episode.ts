/**
 * Previous and next of the episode bars, through the queue (E14).
 *
 * @module domains/player/components/EpisodeDockBar/next-episode
 */
import { dispatch } from '@player/commands'
import { navigateTo } from '@player/components/MediaShell/browser'
import { willQueueFollow } from '@player/components/MediaShell/use-queue-follow'
import { playerStore } from '@player/stores/use-player-store/store'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import type { DockLinks } from '@player/utils/dock-links'
import { getQueuedNextEpisode } from '@player/utils/next-episode'
import { getQueueNeighbours } from '@player/utils/queue-neighbours'

const getNeighbours = () => {
  const state = playerStore.getState()
  return selectCurrentItem(state)?.kind === 'episode'
    ? getQueueNeighbours(state.queue)
    : {}
}

/**
 * Plays what follows in the queue; the page goes with it. The episode after
 * this one is opened even when no dock follows the queue, and it is also what
 * comes next when nothing is queued.
 */
export const playNextEpisode = (links: DockLinks): void => {
  const current = selectCurrentItem(playerStore.getState())
  const { next } = getNeighbours()
  if (next) dispatch({ type: 'next', reason: 'user' })
  const isOther =
    next &&
    !(current?.kind === 'episode' && getQueuedNextEpisode(current, [next]))
  if (isOther) return
  // The queue follow rule already opened the page when `next` moved to it.
  const { nextHref } = links
  if (nextHref && !willQueueFollow(nextHref)) void navigateTo(nextHref)
}

/** Goes back to the last item played, or to the episode before this one. */
export const playPreviousEpisode = (links: DockLinks): void => {
  if (getNeighbours().previous)
    dispatch({ type: 'previous', positionSeconds: 0 })
  else if (links.previousHref) void navigateTo(links.previousHref)
}
