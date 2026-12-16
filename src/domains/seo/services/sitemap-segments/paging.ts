/**
 * Pure paging math of the entity segments.
 *
 * @module domains/seo/services/sitemap-segments/paging
 */
import type { SitemapPageLayout } from '@seo/repositories/sitemap-entities'

/** Pages of a layout: one per boundary, one for the tail, at least one. */
export const pageCountOf = ({ boundaries, hasTail }: SitemapPageLayout) =>
  Math.max(1, boundaries.length + (hasTail ? 1 : 0))

/**
 * Id after which page `page` (1-based) starts.
 *
 * @returns `null` for page 1 (from the beginning), the closing id of the
 *   previous page otherwise, `undefined` when the page is past the layout
 */
export const afterIdOf = (
  { boundaries }: SitemapPageLayout,
  page: number
): number | null | undefined => {
  if (page === 1) return null
  return page > 1 ? boundaries[page - 2] : undefined
}

/** Window of page `page` (1-based) of an in-memory list. */
export const sliceRows = <T>(rows: T[], page: number, size: number): T[] =>
  rows.slice((page - 1) * size, page * size)

/** Last id of page `page` (1-based); `null` for the open-ended last page. */
export const untilIdOf = (
  { boundaries }: SitemapPageLayout,
  page: number
): number | null => (page >= 1 ? (boundaries[page - 1] ?? null) : null)
