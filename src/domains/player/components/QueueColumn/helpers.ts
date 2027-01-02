/**
 * Mapping from queue state to the rows of the queue column.
 *
 * @module domains/player/components/QueueColumn/helpers
 */
import { countNoun } from '@player/utils/media-noun'
import { clientText } from '@shared/i18n/translate/client'
import type { MediaItem, QueueState } from '@player/types'
import { getCurrentUid, isInAutoRow } from '@player/services/queue'
import { formatClock } from '@player/utils/format-time'
import { getMangaExtras, getMangaRowTitle } from './manga-rows'
import type { QueueRowData } from './QueueRow'

/** Kind label of a row, in the product language. */
export const getRowLabel = (item: MediaItem): string => {
  const detail = (text?: string) => (text ? ` · ${text}` : '')
  const minutes = item.durationSeconds
    ? ` · ${Math.max(1, Math.round(item.durationSeconds / 60))} MIN`
    : ''
  if (item.kind === 'music')
    return `${clientText('SONG')}${detail(item.subtitle)}`
  if (item.kind === 'episode')
    return `${clientText('EP {number}', { number: item.payload.number })}${minutes}`
  if (item.kind === 'trailer') {
    const clock = item.durationSeconds
      ? detail(formatClock(item.durationSeconds))
      : ''
    return `${clientText('TRAILER')}${clock}`
  }
  return clientText('MANGA')
}

const toRow = (
  item: MediaItem,
  flags: Pick<QueueRowData, 'isCurrent' | 'isHistory'> = {}
): QueueRowData => ({
  uid: item.uid,
  title: getMangaRowTitle(item),
  label: getRowLabel(item),
  kind: item.kind,
  artworkUrl: item.artworkUrl,
  ...(isInAutoRow(item) && { isAuto: true }),
  ...flags,
})

/** Upcoming rows of `items`, as the column shows them. */
export const toUpcomingRows = (items: readonly MediaItem[]): QueueRowData[] =>
  items.map((item) => toRow(item))

/**
 * Index in `playOrder` for the `upcomingIndex`-th row after the current one.
 *
 * @remarks
 * The `move` command works on play order (linear queues: the user order), and
 * the upcoming rows start right after the cursor.
 */
export const toQueueIndex = (queue: QueueState, upcomingIndex: number) =>
  queue.cursor + 1 + upcomingIndex

/** Groups of rows plus the heading summary and mode flags for `queue`. */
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
  const count = countNoun(queued.length, 'item')
  return {
    current: current ? toRow(current, { isCurrent: true }) : undefined,
    upcoming: upcoming.map((item) => toRow(item)),
    history: history.map((item) => toRow(item, { isHistory: true })),
    ...getMangaExtras(current),
    summary: seconds > 0 ? `${count} · ${formatClock(seconds)}` : count,
    isShuffle: queue.shuffle.enabled,
    repeat: queue.repeat,
    /** Crossfade only applies to music, so it is offered when some is queued. */
    canCrossfade: queued.some((item) => item.kind === 'music'),
  }
}
