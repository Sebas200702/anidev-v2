/**
 * Pure helpers of the manga reading order.
 *
 * @module domains/manga/components/manga-reading-order/helpers
 */
import type { AnimeWatchOrderEntry } from '@anime/types'
import type { ReadingOrderEntry } from '@manga/mappers/reading-order'

/**
 * A reading order title in the shape the shared timeline draws. The timeline
 * prints `type · premiered · episodes`, so the manga facts (`Manga · 2004 ·
 * 24 vol`) travel as `type` and the other two stay empty.
 */
export const toTimelineEntry = ({
  imageUrl,
  meta,
  titleEnglish,
  ...entry
}: ReadingOrderEntry): AnimeWatchOrderEntry => ({
  ...entry,
  titleEnglish: titleEnglish ?? null,
  type: meta,
  premiered: null,
  episodes: null,
  status: null,
  smallImageUrl: imageUrl,
})

/**
 * "Full reading order · N" link of the Overview row.
 *
 * @param href - Reading order tab URL; absent on the tab itself
 */
export const getReadingOrderLink = (
  href: string | undefined,
  entries: readonly ReadingOrderEntry[]
) =>
  href
    ? {
        viewAllHref: href,
        viewAllLabel: `Full reading order · ${entries.length}`,
      }
    : {}
