/**
 * Mapping from queue state to the rows of the queue column.
 *
 * @module domains/player/components/QueueColumn/helpers
 */
import type { MediaItem, QueueState } from '@player/types'
import { getCurrentUid } from '@player/services/queue'
import { formatClock } from '@player/utils/format-time'
import type { QueueRowData } from './QueueRow'

/** Kind label of a row, in the product language. */
export const getRowLabel = (item: MediaItem): string => {
  const detail = (text?: string) => (text ? ` · ${text}` : '')
  if (item.kind === 'music') return `TEMA${detail(item.subtitle)}`
  if (item.kind === 'episode') return `EP ${item.payload.number}`
  if (item.kind === 'trailer') return 'TRÁILER'
  return `MANGA${detail(item.subtitle)}`
}

const toRow = (
  item: MediaItem,
  flags: Pick<QueueRowData, 'isCurrent' | 'isHistory'> = {}
): QueueRowData => ({
  uid: item.uid,
  title: item.title,
  label: getRowLabel(item),
  artworkUrl: item.artworkUrl,
  ...flags,
})

/** Groups of rows plus the heading summary for `queue`. */
export const getQueueRows = (queue: QueueState) => {
  const currentUid = getCurrentUid(queue)
  const pick = (uids: readonly string[]) =>
    uids.flatMap((uid) => (queue.items[uid] ? [queue.items[uid]] : []))
  const current = currentUid ? queue.items[currentUid] : undefined
  const upcoming = pick(queue.playOrder.slice(queue.cursor + 1))
  const history = pick(queue.history).reverse()
  const queued = pick(queue.order)
  const seconds = queued.reduce(
    (total, item) => total + (item.durationSeconds ?? 0),
    0
  )
  const count = `${queued.length} ${queued.length === 1 ? 'ítem' : 'ítems'}`
  return {
    current: current ? toRow(current, { isCurrent: true }) : undefined,
    upcoming: upcoming.map((item) => toRow(item)),
    history: history.map((item) => toRow(item, { isHistory: true })),
    summary: seconds > 0 ? `${count} · ${formatClock(seconds)}` : count,
  }
}
