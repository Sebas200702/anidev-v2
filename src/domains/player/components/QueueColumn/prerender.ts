/**
 * Static first paint of the queue, before the shell hydrates.
 *
 * @module domains/player/components/QueueColumn/prerender
 * @remarks
 * The React island needs its bundle before it can render the column. This
 * reads the saved snapshot synchronously from a tiny script and paints the
 * "Up next" rows into the page's `[data-player-queue]` slot; `QueueColumn`
 * removes them once its own rows are there, so the swap never shows a blank
 * frame. A chapter page also embeds the chapters that follow (`data-upcoming`
 * of the dock): when the saved queue does not already follow this chapter,
 * those rows are painted instead, so the list is complete from the first
 * frame in every entry path (hard load, empty storage, soft navigation).
 */
import { readQueueSnapshot } from '@player/services/persistence'
import type { QueueState } from '@player/types'
import { parseDockItem } from '@player/utils/dock-item'
import { getSeedItems } from '@player/utils/next-chapter'
import { getQueueRows, toUpcomingRows } from './helpers'
import {
  PRERENDER_SELECTOR,
  renderUpcomingItems,
  renderUpcomingRows,
} from './markup'

export { PRERENDER_SELECTOR, renderUpcomingItems } from './markup'

/** Markup of the upcoming rows of `queue`, empty when nothing is queued. */
export const renderQueuePrerender = (queue: QueueState): string =>
  renderUpcomingRows(getQueueRows(queue).upcoming)

/**
 * Markup for a page: the saved queue when it already follows the dock's
 * chapter, else the chapters the page embedded, else the saved queue.
 */
export const renderPagePrerender = (
  dock: HTMLElement | null,
  queue: QueueState | undefined
): string => {
  const item = parseDockItem(dock?.dataset.item)
  const saved = queue ? renderQueuePrerender(queue) : ''
  if (item?.kind !== 'manga') return saved
  const current = queue ? getQueueRows(queue) : undefined
  const currentUid = queue?.playOrder[queue.cursor]
  const isSameChapter =
    currentUid !== undefined &&
    queue?.items[currentUid]?.resourceId === item.resourceId
  if (isSameChapter && (current?.upcoming.length ?? 0) > 0) return saved
  const seeded = getSeedItems(dock?.dataset, item)
  return seeded.length > 0 ? renderUpcomingRows(toUpcomingRows(seeded)) : saved
}

/** Paints the queue rows into the page's slot, unless the live column owns it. */
export const paintQueuePrerender = (): void => {
  const slot = document.querySelector<HTMLElement>('[data-player-queue]')
  if (!slot) return
  const isStatic = Array.from(slot.children).every((child) =>
    child.matches(PRERENDER_SELECTOR)
  )
  if (!isStatic) return
  const dock = document.querySelector<HTMLElement>('[data-player-dock]')
  const html = renderPagePrerender(dock, readQueueSnapshot()?.queue)
  if (html) slot.innerHTML = html
}

/** Drops the static rows once the live column replaces them. */
export const removeQueuePrerender = (slot: ParentNode): void => {
  for (const node of slot.querySelectorAll(PRERENDER_SELECTOR)) node.remove()
}
