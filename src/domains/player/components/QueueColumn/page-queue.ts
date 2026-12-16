/**
 * The queue column a player page renders on the server.
 *
 * @module domains/player/components/QueueColumn/page-queue
 * @remarks
 * One column, client and server: the page builds the queue the shell will
 * hold once it seeds the page (its own item playing, the episodes or
 * chapters it knows next) with the same queue reducer, reads it with the
 * same `getQueueRows`, and renders the same `QueueColumnView` without client
 * JS. The shell's live column replaces it on hydration.
 */
import { applyCommand, createQueueState } from '@player/services/queue'
import type { MediaItem, QueueState } from '@player/types'
import {
  UPCOMING_EPISODES_LIMIT,
  createNextEpisodeItem,
  readUpcomingEpisodes,
} from '@player/utils/next-episode'
import { getQueueRows } from './helpers'
import type { QueueActions, QueueColumnViewProps } from './QueueColumnView'

/**
 * Upcoming items a page knows on the server: the chapters it resolved, or
 * the episodes of its `upcoming` JSON. Songs have none (their queue lives in
 * the browser).
 */
export const getPageSeedItems = (
  item: MediaItem,
  upcoming: string | undefined,
  upcomingItems: readonly MediaItem[]
): MediaItem[] => {
  if (upcomingItems.length > 0) return [...upcomingItems]
  if (item.kind !== 'episode') return []
  return readUpcomingEpisodes({ upcoming })
    .filter(({ number }) => number > item.payload.number)
    .slice(0, UPCOMING_EPISODES_LIMIT)
    .map(({ number, title, imageUrl }) =>
      createNextEpisodeItem(item, number, title, imageUrl)
    )
}

/** The queue with the page item playing and the seed items after it. */
export const buildPageQueue = (
  item: MediaItem,
  seed: readonly MediaItem[]
): QueueState =>
  applyCommand(createQueueState(), {
    type: 'enqueueMany',
    items: [item, ...seed],
    id: 'page-seed',
    actorId: 'server',
    issuedAt: 0,
    baseRevision: 0,
  })

const noop = () => undefined

/** Static markup has no behaviour: the live column brings the actions. */
const STATIC_ACTIONS: QueueActions = {
  onSelect: noop,
  onRemove: noop,
  onPlayNext: noop,
  onMove: noop,
  onKeyMove: noop,
  onClear: noop,
  onClearHistory: noop,
  onShuffle: noop,
  onRepeat: noop,
  onCrossfade: noop,
}

/** Props of the server-rendered `QueueColumnView` of a page. */
export const getPageColumnProps = (
  item: MediaItem,
  seed: readonly MediaItem[]
): QueueColumnViewProps => ({
  ...getQueueRows(buildPageQueue(item, seed)),
  crossfadeSeconds: 0,
  actions: STATIC_ACTIONS,
})
