/**
 * Server-painted queue column of a player page.
 *
 * @module domains/player/components/QueueColumn/page-queue
 * @remarks
 * The column must arrive with content, never empty while the shell loads:
 * the server paints the page's own item as "Now playing" and the items the
 * page already knows as "Up next" (the episode window, the resolved
 * chapters). A saved queue in the browser repaints it before the page shows
 * (`paintQueuePrerender`), and the live column replaces both on hydration.
 */
import type { MediaItem } from '@player/types'
import {
  UPCOMING_EPISODES_LIMIT,
  createNextEpisodeItem,
  readUpcomingEpisodes,
} from '@player/utils/next-episode'
import { toUpcomingRows } from './helpers'
import { renderGroup, wrapPrerender } from './markup'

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

/** "Now playing" with the page item, then "Up next" with the seed items. */
export const renderPageQueue = (
  item: MediaItem,
  upcoming: readonly MediaItem[]
): string => {
  const [current] = toUpcomingRows([item])
  const rows = toUpcomingRows(upcoming)
  return wrapPrerender(
    renderGroup('Now playing', current ? [current] : []) +
      renderGroup(`Up next · ${rows.length}`, rows)
  )
}
