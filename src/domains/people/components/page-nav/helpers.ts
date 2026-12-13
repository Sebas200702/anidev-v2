/**
 * Pure helpers of the paged-tab navigation.
 *
 * @module domains/people/components/page-nav/helpers
 */

/** Number of pages of `total` items; `0` items still make one page. */
export const getPageCount = (total: number, pageSize: number): number =>
  Math.max(1, Math.ceil(total / pageSize))

/** URL of a page of a tab; the first page is the bare path. */
export const getPageHref = (path: string, page: number): string =>
  page <= 1 ? path : `${path}?page=${page}`

/**
 * Reads the 1-based `page` query param.
 *
 * @param raw - `searchParams.get('page')`
 * @returns A positive integer; anything else is page 1
 */
export const parsePage = (raw: string | null): number => {
  const page = Number(raw)
  return Number.isInteger(page) && page >= 1 && page <= 10_000 ? page : 1
}
