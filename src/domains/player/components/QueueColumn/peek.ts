/**
 * Phone queue peek data — the next item and the upcoming count.
 *
 * @module domains/player/components/QueueColumn/peek
 * @remarks
 * Below `lg` the queue column is hidden and `QueuePeekView` stands in for it
 * under the player, opening `QueueDrawer`. The server renders it from the
 * page queue and the shell's live `QueuePeek` from the store, both through
 * these helpers.
 */
import { clientText } from '@shared/i18n/translate/client'
import type { MediaKind } from '@player/types'
import type { QueueRowData } from './QueueRow'

/** What the peek shows: the next row, if any, and the upcoming count. */
export interface QueuePeekData {
  next?: QueueRowData
  count: number
}

/** The first upcoming row and how many there are. */
export const getPeekData = (
  upcoming: readonly QueueRowData[]
): QueuePeekData => ({
  next: upcoming[0],
  count: upcoming.length,
})

/** Thumbnail box of the next item: 16:9 for video, square otherwise. */
export const getPeekThumbClass = (kind?: MediaKind): string =>
  kind === 'episode' || kind === 'trailer' ? 'h-8 w-14' : 'size-8'

/** Kicker of the peek: `Up next · 21`, or `Queue` when nothing follows. */
export const getPeekKicker = (count: number): string =>
  count > 0
    ? clientText('Up next · {value}', { value: count })
    : clientText('Queue')
