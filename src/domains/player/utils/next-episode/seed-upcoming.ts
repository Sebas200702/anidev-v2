/**
 * Seeds the upcoming episodes of the page into the queue.
 *
 * @module domains/player/utils/next-episode/seed-upcoming
 * @remarks
 * A page worth of episodes goes in as ONE store update when nothing follows
 * the current item (the common case on page entry), so the column paints the
 * whole list at once instead of re-rendering per row. When the user already
 * queued something after it, each episode goes behind the earlier ones of its
 * series that wait there, or right behind the current item (last first), so
 * the auto items stay ahead of the user's and in order.
 */
import { dispatch } from '@player/commands/dispatch'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import type { EpisodeItem } from '@player/types'

/**
 * Queues `item` behind the closest earlier episode of its series that is still
 * waiting.
 *
 * @returns `false`, with nothing done, when none is
 */
const placeAfterEarlier = (item: EpisodeItem): boolean => {
  const { items, playOrder, cursor } = playerStore.getState().queue
  const { malId, number } = item.payload
  let last = 0
  let position = -1
  for (let index = cursor + 1; index < playOrder.length; index++) {
    const queued = items[playOrder[index] as string]
    if (queued?.kind !== 'episode' || queued.payload.malId !== malId) continue
    if (queued.payload.number >= number || queued.payload.number < last)
      continue
    last = queued.payload.number
    position = index
  }
  if (position === -1) return false
  dispatch({ type: 'playNext', item })
  dispatch({ type: 'move', uid: item.uid, toIndex: position + 1 })
  return true
}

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
  const following = [...items].filter((item) => !placeAfterEarlier(item))
  for (const item of following.reverse()) dispatch({ type: 'playNext', item })
}
