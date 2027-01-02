/**
 * Seeds the upcoming episodes of the page into the queue.
 *
 * @module domains/player/utils/next-episode/seed-upcoming
 * @remarks
 * They go in the automatic row, behind whatever the viewer queued. A page
 * worth of episodes goes in as ONE store update when that row is empty (the
 * common case on page entry), so the column paints the whole list at once.
 * Otherwise each one takes its place in the order of the series.
 */
import { dispatch } from '@player/commands/dispatch'
import { isInAutoRow } from '@player/services/queue'
import { playerStore } from '@player/stores/use-player-store/store'
import type { EpisodeItem } from '@player/types'

/** Where `item` belongs among the waiting automatic episodes. */
const placeInRow = (item: EpisodeItem): number => {
  const { items, playOrder, cursor } = playerStore.getState().queue
  const { malId, number } = item.payload
  let first = -1
  let after = -1
  for (let index = cursor + 1; index < playOrder.length; index++) {
    const queued = items[playOrder[index] as string]
    if (!isInAutoRow(queued)) continue
    if (first === -1) first = index
    if (queued?.kind !== 'episode' || queued.payload.malId !== malId) continue
    if (queued.payload.number < number) after = index
  }
  return after === -1 ? first : after + 1
}

/** @param items - Episodes after the current one, in order, marked `auto` */
export const seedUpcomingEpisodes = (items: readonly EpisodeItem[]): void => {
  if (items.length === 0) return
  const { queue } = playerStore.getState()
  const waiting = queue.playOrder.slice(queue.cursor + 1)
  if (!waiting.some((uid) => isInAutoRow(queue.items[uid]))) {
    dispatch({ type: 'enqueueMany', items: [...items] })
    return
  }
  for (const item of items) {
    const toIndex = placeInRow(item)
    dispatch({ type: 'enqueue', item })
    if (toIndex !== -1) dispatch({ type: 'move', uid: item.uid, toIndex })
  }
}
