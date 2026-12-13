/**
 * Plays the next episode through the queue (E14).
 *
 * @module domains/player/components/EpisodeDockBar/next-episode
 */
import { dispatch } from '@player/commands'
import { navigateTo } from '@player/components/MediaShell/browser'
import { willQueueFollow } from '@player/components/MediaShell/use-queue-follow'
import { playerStore } from '@player/stores/use-player-store/store'
import {
  selectCurrentItem,
  selectUpcomingUids,
} from '@player/stores/use-player-store/selectors'
import type { DockLinks } from '@player/utils/dock-links'
import { getQueuedNextEpisode } from '@player/utils/next-episode'

/**
 * Advances the queue when the next episode waits at its head (it plays at
 * once, with the saved resume rules), then opens that episode's page so the
 * dock is there to receive it. Without a queued episode it only navigates.
 */
export const playNextEpisode = (links: DockLinks): void => {
  const state = playerStore.getState()
  const current = selectCurrentItem(state)
  const upcoming = selectUpcomingUids(state).flatMap((uid) => {
    const item = state.queue.items[uid]
    return item ? [item] : []
  })
  if (current?.kind === 'episode' && getQueuedNextEpisode(current, upcoming))
    dispatch({ type: 'next', reason: 'user' })
  // The queue follow rule already opened the page when `next` moved to it.
  const { nextHref } = links
  if (nextHref && !willQueueFollow(nextHref)) void navigateTo(nextHref)
}
