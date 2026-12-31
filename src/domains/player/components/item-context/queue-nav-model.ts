/**
 * What the previous / next cards show for the queue.
 *
 * @module domains/player/components/item-context/queue-nav-model
 */
import { clientText } from '@shared/i18n/translate/client'
import type { MediaItem, QueueState } from '@player/types'
import { getCurrentUid } from '@player/services/queue'
import { getItemRoute } from '@player/utils/item-route'
import { getQueueNeighbours } from '@player/utils/queue-neighbours'
import type { ArtworkAspect, ItemNavCard, NavSide } from './types'

/** A card taken from the queue. */
export interface QueueNavCard extends ItemNavCard {
  aspect: ArtworkAspect
  /** Episodes keep their artwork and title coverable by the preferences. */
  hasSpoilers: boolean
}

/** `page` leaves the card the page came with, `none` disables it. */
export type QueueNavSide = QueueNavCard | 'page' | 'none'

const ASPECTS: Record<MediaItem['kind'], ArtworkAspect> = {
  episode: 'video',
  trailer: 'video',
  music: 'square',
  manga: 'page',
}

const toLabel = (item: MediaItem): string => {
  if (item.kind === 'episode')
    return `E${String(item.payload.number).padStart(2, '0')}`
  if (item.kind === 'music')
    return item.payload.themeLabel ?? clientText('Song')
  return item.kind === 'manga'
    ? (item.subtitle ?? clientText('Chapter'))
    : clientText('Trailer')
}

const toTitle = (item: MediaItem, current: MediaItem): string => {
  // A chapter's number is already its label.
  if (!item.subtitle || item.kind === 'manga') return item.title
  if (item.kind === 'music') return `${item.title} — ${item.subtitle}`
  // The anime only matters when it is not the one of this page.
  return item.subtitle === current.subtitle
    ? item.title
    : `${item.subtitle} · ${item.title}`
}

/** Card of `item`, seen from the page of `current`. */
export const toQueueNavCard = (
  item: MediaItem,
  current: MediaItem,
  side: NavSide
): QueueNavCard => ({
  label:
    side === 'next'
      ? clientText('{label} · Next', { label: toLabel(item) })
      : toLabel(item),
  title: toTitle(item, current),
  // A trailer has no page: the card plays it where it is.
  href: getItemRoute(item) ?? '#',
  imageUrl: item.artworkUrl,
  aspect: ASPECTS[item.kind],
  hasSpoilers: item.kind === 'episode',
})

/**
 * Both cards for the page of `resourceId`, or `undefined` when the queue is
 * playing something else and says nothing about this page.
 *
 * @remarks
 * An episode or a chapter goes on with its series past the ends of the queue,
 * as its buttons do. A song does not, unless it is alone.
 */
export const getQueueNav = (
  queue: QueueState,
  resourceId: string
): Record<NavSide, QueueNavSide> | undefined => {
  const current = queue.items[getCurrentUid(queue) ?? '']
  if (current?.resourceId !== resourceId) return undefined
  const { previous, next } = getQueueNeighbours(queue)
  const isAlone = !previous && !next
  const missing = current.kind === 'music' && !isAlone ? 'none' : 'page'
  return {
    previous: previous
      ? toQueueNavCard(previous, current, 'previous')
      : missing,
    next: next ? toQueueNavCard(next, current, 'next') : missing,
  }
}
