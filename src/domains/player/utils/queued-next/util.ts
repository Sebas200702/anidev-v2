/**
 * What the queue plays after the current item, worded for an end card.
 *
 * @module domains/player/utils/queued-next/util
 */
import type { QueueState } from '@player/types'
import { getQueueNeighbours } from '@player/utils/queue-neighbours'

/**
 * @returns `undefined` when nothing is queued. The next chapter of the same
 * manga is named by itself, anything else with its title.
 */
export const queuedNext = (queue: QueueState): string | undefined => {
  const { next } = getQueueNeighbours(queue)
  if (!next) return undefined
  const uid = queue.playOrder[queue.cursor]
  const now = uid === undefined ? undefined : queue.items[uid]
  const isSameManga =
    now?.kind === 'manga' &&
    next.kind === 'manga' &&
    now.payload.mangaId === next.payload.mangaId
  if (isSameManga) return next.subtitle ?? next.title
  return [next.title, next.subtitle].filter(Boolean).join(' · ')
}
