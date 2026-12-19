/**
 * Reading defaults and spread layout.
 *
 * @module domains/player/engines/manga/reading/util
 */
import type { MangaPage } from '@player/manga-sources'
import {
  LTR_MANGA_TYPES,
  VERTICAL_MANGA_TYPES,
  WIDE_PAGE_RATIO,
} from '@player/engines/manga/constants'
import type { ReadingDirection, ReadingMode } from '@player/engines/manga/types'

/** Default direction for a manga type (manhwa vertical, comic LTR, else RTL). */
export const defaultDirection = (type?: string): ReadingDirection => {
  const normalized = type?.toLowerCase() ?? ''
  if ((VERTICAL_MANGA_TYPES as readonly string[]).includes(normalized)) {
    return 'vertical'
  }
  if ((LTR_MANGA_TYPES as readonly string[]).includes(normalized)) return 'ltr'
  return 'rtl'
}

/** Default layout for a direction. */
export const defaultMode = (direction: ReadingDirection): ReadingMode =>
  direction === 'vertical' ? 'vertical' : 'single'

/** Whether a page is a spread by itself; unknown sizes count as regular. */
export const isWidePage = (page: MangaPage): boolean =>
  Boolean(page.width && page.height) &&
  (page.width as number) / (page.height as number) >= WIDE_PAGE_RATIO

/**
 * Groups page indices into spreads for double-page mode: the cover alone, the
 * rest in pairs, and wide pages always on their own.
 */
export const buildSpreads = (pages: readonly MangaPage[]): number[][] => {
  const spreads: number[][] = []
  let pending: number[] = []
  const flush = () => {
    if (pending.length > 0) spreads.push(pending)
    pending = []
  }
  for (const [position, page] of pages.entries()) {
    if (position === 0 || isWidePage(page)) {
      flush()
      spreads.push([page.index])
      continue
    }
    pending.push(page.index)
    if (pending.length === 2) flush()
  }
  flush()
  return spreads
}

/** Records a page's real size in place, once its image has loaded. */
export const withPageSize = (
  pages: MangaPage[],
  index: number,
  width: number,
  height: number
): void => {
  const page = pages.find((candidate) => candidate.index === index)
  if (page) Object.assign(page, { width, height })
}
