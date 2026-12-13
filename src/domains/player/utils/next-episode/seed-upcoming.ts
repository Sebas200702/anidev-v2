/**
 * Seeds the upcoming episodes of the page into the queue.
 *
 * @module domains/player/utils/next-episode/seed-upcoming
 * @remarks
 * A page worth of episodes goes in as ONE store update when nothing follows
 * the current item (the common case on page entry), so the column paints the
 * whole list at once instead of re-rendering per row. When the user already
 * queued something after it, each episode is inserted right behind the
 * current item (last first) so the auto items stay ahead of the user's.
 */
import { dispatch } from '@player/commands/dispatch'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import type { EpisodeItem } from '@player/types'

/** @param items - Episodes after the current one, in order, marked `auto` */
export const seedUpcomingEpisodes = (items: readonly EpisodeItem[]): void => {
  if (items.length === 0) return
  const state = playerStore.getState()
  const current = selectCurrentItem(state)
  const { order } = state.queue
  const position = current ? order.indexOf(current.uid) : -1
  const hasFollowing = position >= 0 && position < order.length - 1
  if (!hasFollowing) {
    dispatch({ type: 'enqueueMany', items: [...items] })
    return
  }
  for (const item of [...items].reverse()) dispatch({ type: 'playNext', item })
}
